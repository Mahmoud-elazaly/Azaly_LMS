BEGIN;
INSERT INTO identity."user" (id, name, email, role) VALUES
  ('visibility-staff', 'Assigned author', 'visibility-staff@example.test', 'INSTRUCTOR'),
  ('visibility-other-staff', 'Other author', 'visibility-other-staff@example.test', 'INSTRUCTOR'),
  ('visibility-learner', 'Enrolled student', 'visibility-learner@example.test', 'STUDENT'),
  ('visibility-other-learner', 'Other student', 'visibility-other-learner@example.test', 'STUDENT');
INSERT INTO identity.session (id, token, user_id, expires_at)
  SELECT id, id || '-token', id, now() + interval '1 hour'
  FROM identity."user" WHERE id LIKE 'visibility-%';

INSERT INTO public.courses (id, slug) VALUES ('8f26ed4d-69d9-41fe-84c9-6dd7f472e827', 'visibility-sql-probe');
INSERT INTO authoring.drafts (course_id, owner_id, document) VALUES
  ('8f26ed4d-69d9-41fe-84c9-6dd7f472e827', 'visibility-staff', '{"slug":"visibility-sql-probe","modules":[],"position":0,"translations":{}}');
INSERT INTO public.course_versions (id, course_id, revision, published_at) VALUES
  ('29ba590a-dbc2-401c-bb9f-192cc7219e4d', '8f26ed4d-69d9-41fe-84c9-6dd7f472e827', 1, now()),
  ('622b0285-93c4-47b5-abf9-5291d0dacc69', '8f26ed4d-69d9-41fe-84c9-6dd7f472e827', 2, now());
INSERT INTO public.course_translations (version_id, locale, title, summary) VALUES
  ('29ba590a-dbc2-401c-bb9f-192cc7219e4d', 'en', 'English edition', 'First revision'),
  ('622b0285-93c4-47b5-abf9-5291d0dacc69', 'ar', 'Arabic edition', 'Second revision');
INSERT INTO authoring.snapshots (version_id, document) VALUES
  ('29ba590a-dbc2-401c-bb9f-192cc7219e4d', '{"modules":[]}'),
  ('622b0285-93c4-47b5-abf9-5291d0dacc69', '{"modules":[]}');
INSERT INTO learning.enrollments (id, student_id, course_id, version_id) VALUES
  ('fcb0fd1d-06a3-4dd6-b931-85337f130e19', 'visibility-learner',
    '8f26ed4d-69d9-41fe-84c9-6dd7f472e827', '29ba590a-dbc2-401c-bb9f-192cc7219e4d');

DO $acl$
DECLARE
  studio regprocedure := 'authoring.studio_course(text,uuid)';
  enrolled regprocedure := 'learning.enrollment_access(text,text,uuid)';
BEGIN
  IF (SELECT count(*) FROM pg_proc p JOIN pg_roles r ON r.oid=p.proowner
      WHERE ((p.oid=studio AND r.rolname='academy_authoring_definer')
          OR (p.oid=enrolled AND r.rolname='academy_learner_definer'))
        AND p.prosecdef AND p.proconfig @> ARRAY['search_path=pg_catalog']
        AND NOT r.rolcanlogin AND NOT r.rolsuper) <> 2
    OR EXISTS (SELECT FROM pg_proc p CROSS JOIN LATERAL aclexplode(p.proacl) g
      WHERE p.oid IN (studio, enrolled) AND g.grantee=0 AND g.privilege_type='EXECUTE')
    OR has_function_privilege('academy_reader', studio, 'EXECUTE')
    OR has_function_privilege('academy_reader', enrolled, 'EXECUTE')
    OR has_function_privilege('academy_learner_runtime', studio, 'EXECUTE')
    OR has_function_privilege('academy_authoring_runtime', enrolled, 'EXECUTE')
    OR has_table_privilege('academy_reader', 'authoring.snapshots', 'SELECT')
    OR has_table_privilege('academy_learner_runtime', 'learning.enrollments', 'SELECT')
  THEN RAISE EXCEPTION 'Visibility projection permissions diverged'; END IF;
END;
$acl$;

SET LOCAL ROLE academy_authoring_runtime;
DO $staff$
DECLARE
  key uuid := '8f26ed4d-69d9-41fe-84c9-6dd7f472e827';
BEGIN
  IF (authoring.studio_course('visibility-staff-token', key)->'publication')
    IS DISTINCT FROM '{"revision":2,"matchesDraft":false}'::jsonb THEN
    RAISE EXCEPTION 'Studio did not report the saved draft difference';
  END IF;
  BEGIN
    PERFORM authoring.studio_course('visibility-other-staff-token', key);
    RAISE EXCEPTION 'Unassigned instructor read publication status';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END;
$staff$;

SET LOCAL ROLE academy_learner_runtime;
DO $student$
DECLARE
  key uuid := 'fcb0fd1d-06a3-4dd6-b931-85337f130e19';
  expected jsonb := jsonb_build_object('id',key,'revision',1,'languages',ARRAY['en']);
BEGIN
  IF learning.enrollment_access('visibility-learner-token', 'visibility-sql-probe', NULL) IS DISTINCT FROM expected
     OR learning.enrollment_access('visibility-learner-token', NULL, key) IS DISTINCT FROM expected THEN
    RAISE EXCEPTION 'Student projection did not use the pinned revision';
  END IF;
  IF learning.enrollment_access('visibility-other-learner-token', 'visibility-sql-probe', NULL) IS NOT NULL
     OR learning.enrollment_access('visibility-other-learner-token', NULL, key) IS NOT NULL THEN
    RAISE EXCEPTION 'A student read another enrollment';
  END IF;
  BEGIN
    PERFORM learning.enrollment_access('visibility-staff-token', NULL, key);
    RAISE EXCEPTION 'Staff token passed the Student boundary';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END;
$student$;
ROLLBACK;
