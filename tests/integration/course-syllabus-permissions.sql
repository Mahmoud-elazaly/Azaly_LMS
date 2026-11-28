BEGIN;
INSERT INTO public.courses (id,slug) VALUES
  ('03160000-0000-4000-8000-000000000001','syllabus-public'),
  ('03160000-0000-4000-8000-000000000002','syllabus-withdrawn'),
  ('03160000-0000-4000-8000-000000000003','syllabus-draft');
UPDATE public.courses SET withdrawn_at = now() WHERE slug = 'syllabus-withdrawn';

INSERT INTO public.course_versions (id,course_id,revision,published_at) VALUES
  ('03160000-0000-4000-8000-000000000011','03160000-0000-4000-8000-000000000001',1,now()),
  ('03160000-0000-4000-8000-000000000012','03160000-0000-4000-8000-000000000001',2,now()),
  ('03160000-0000-4000-8000-000000000013','03160000-0000-4000-8000-000000000001',3,now() + interval '1 day'),
  ('03160000-0000-4000-8000-000000000021','03160000-0000-4000-8000-000000000002',1,now()),
  ('03160000-0000-4000-8000-000000000031','03160000-0000-4000-8000-000000000003',1,NULL);
INSERT INTO public.course_translations (version_id,locale,title,summary)
SELECT id,'en','Course title','Course summary' FROM public.course_versions WHERE id::text LIKE '03160000-%';
INSERT INTO public.course_translations (version_id,locale,title,summary) VALUES
  ('03160000-0000-4000-8000-000000000011','ar','الدورة','ملخص');

INSERT INTO authoring.snapshots (version_id,document)
SELECT id, '{
  "modules":[{"titles":{"en":"Visible module"},"lessons":[
    {"id":"03160000-0000-4000-8000-000000000061","titles":{"en":"First lesson"},"blocks":[{"translations":{"en":"private-lesson-body"}}]},
    {"id":"03160000-0000-4000-8000-000000000062","titles":{"en":"Second lesson"},"blocks":[]}
  ]}],
  "quizzes":[{"titles":{"en":"Visible quiz"},"questions":[{"correct":1}]}],
  "guidedLabs":[{
    "id":"03160000-0000-4000-8000-000000000081","labMode":"GUIDED",
    "titles":{"ar":"معمل","en":"Visible lab"},"instructions":{"ar":"تعليمات","en":"private-lab-instructions"},
    "commands":"private-command","starter":"private-config","evidencePrompt":{"en":"private-evidence-prompt"},
    "checkpoints":[{"id":"03160000-0000-4000-8000-000000000091","labels":{"ar":"خطوة","en":"private-step"}}]
  }]
}'::jsonb FROM public.course_versions WHERE id::text LIKE '03160000-%';
INSERT INTO authoring.drafts (course_id, document) VALUES
  ('03160000-0000-4000-8000-000000000001', '{"modules":[{"titles":{"en":"unpublished-replacement"}}]}');

DO $acl$
DECLARE
  syllabus regprocedure := 'public.course_syllabus(uuid, public.course_locale)';
BEGIN
  IF NOT EXISTS (SELECT FROM pg_proc p JOIN pg_roles r ON r.oid=p.proowner
      WHERE p.oid=syllabus AND p.prosecdef AND r.rolname='academy_catalog_definer'
        AND p.proconfig @> ARRAY['search_path=pg_catalog'] AND NOT r.rolcanlogin AND NOT r.rolsuper)
    OR EXISTS (SELECT FROM pg_proc p CROSS JOIN LATERAL aclexplode(p.proacl) g
      WHERE p.oid=syllabus AND g.grantee=0 AND g.privilege_type='EXECUTE')
    OR NOT has_function_privilege('academy_reader', syllabus, 'EXECUTE')
    OR has_function_privilege('academy_learner_runtime', syllabus, 'EXECUTE')
    OR has_function_privilege('academy_authoring_runtime', syllabus, 'EXECUTE')
    OR has_table_privilege('academy_reader', 'authoring.snapshots', 'SELECT')
    OR has_any_column_privilege('academy_reader', 'authoring.snapshots', 'SELECT')
    OR has_table_privilege('academy_catalog_definer', 'authoring.drafts', 'SELECT')
    OR has_any_column_privilege('academy_catalog_definer', 'identity.session', 'SELECT')
  THEN RAISE EXCEPTION 'Syllabus scope or permissions diverged'; END IF;
END;
$acl$;

SET LOCAL ROLE academy_reader;
DO $public$
BEGIN
  IF public.course_syllabus('03160000-0000-4000-8000-000000000012', 'en') IS DISTINCT FROM '{
     "modules":[{"title":"Visible module","lessons":[
       {"id":"03160000-0000-4000-8000-000000000061","title":"First lesson"},
       {"id":"03160000-0000-4000-8000-000000000062","title":"Second lesson"}]}],
     "quizzes":["Visible quiz"],"guidedLabs":["Visible lab"]}'::jsonb
  THEN RAISE EXCEPTION 'Syllabus did not return the exact localized title projection'; END IF;

  IF public.course_syllabus('03160000-0000-4000-8000-000000000012', 'ar') IS NOT NULL
    OR EXISTS (SELECT FROM (VALUES
      ('03160000-0000-4000-8000-000000000011'::uuid),
      ('03160000-0000-4000-8000-000000000013'::uuid),
      ('03160000-0000-4000-8000-000000000021'::uuid),
      ('03160000-0000-4000-8000-000000000031'::uuid)
    ) AS inaccessible(id) WHERE public.course_syllabus(id, 'en') IS NOT NULL)
  THEN RAISE EXCEPTION 'Syllabus exposed a missing locale, superseded, scheduled, withdrawn or draft revision'; END IF;
END;
$public$;
ROLLBACK;
