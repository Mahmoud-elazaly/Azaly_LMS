CREATE ROLE academy_catalog_definer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA public, authoring TO academy_catalog_definer;
GRANT SELECT (id, withdrawn_at) ON public.courses TO academy_catalog_definer;
GRANT SELECT (id, course_id, revision, published_at) ON public.course_versions TO academy_catalog_definer;
GRANT SELECT (version_id, locale) ON public.course_translations TO academy_catalog_definer;
GRANT SELECT (version_id, document) ON authoring.snapshots TO academy_catalog_definer;
--> statement-breakpoint
CREATE FUNCTION public.course_syllabus(version_key uuid, language public.course_locale)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $syllabus$
  SELECT jsonb_build_object(
    'modules', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'title', m.entry->'titles'->>language::text,
        'lessons', coalesce((
          SELECT jsonb_agg(l.entry->'titles'->>language::text ORDER BY l.position)
          FROM jsonb_array_elements(m.entry->'lessons') WITH ORDINALITY l(entry, position)
          WHERE nullif(btrim(l.entry->'titles'->>language::text), '') IS NOT NULL
        ), '[]'::jsonb)
      ) ORDER BY m.position)
      FROM jsonb_array_elements(s.document->'modules') WITH ORDINALITY m(entry, position)
      WHERE nullif(btrim(m.entry->'titles'->>language::text), '') IS NOT NULL
    ), '[]'::jsonb),
    'quizzes', coalesce((
      SELECT jsonb_agg(q.entry->'titles'->>language::text ORDER BY q.position)
      FROM jsonb_array_elements(s.document->'quizzes') WITH ORDINALITY q(entry, position)
      WHERE nullif(btrim(q.entry->'titles'->>language::text), '') IS NOT NULL
    ), '[]'::jsonb),
    'guidedLabs', coalesce((
      SELECT jsonb_agg(l.entry->'titles'->>language::text ORDER BY l.position)
      FROM jsonb_array_elements(s.document->'guidedLabs') WITH ORDINALITY l(entry, position)
      WHERE nullif(btrim(l.entry->'titles'->>language::text), '') IS NOT NULL
    ), '[]'::jsonb)
  )
  FROM authoring.snapshots s
  JOIN public.course_versions v ON v.id = s.version_id
  JOIN public.courses c ON c.id = v.course_id
  JOIN public.course_translations t ON t.version_id = v.id AND t.locale = language
  WHERE v.id = version_key AND c.withdrawn_at IS NULL AND v.published_at <= now()
    AND NOT EXISTS (
      SELECT FROM public.course_versions newer
      WHERE newer.course_id = v.course_id AND newer.published_at <= now() AND newer.revision > v.revision
    );
$syllabus$;
REVOKE ALL ON FUNCTION public.course_syllabus(uuid, public.course_locale) FROM PUBLIC;
GRANT CREATE ON SCHEMA public TO academy_catalog_definer;
ALTER FUNCTION public.course_syllabus(uuid, public.course_locale) OWNER TO academy_catalog_definer;
REVOKE CREATE ON SCHEMA public FROM academy_catalog_definer;
GRANT EXECUTE ON FUNCTION public.course_syllabus(uuid, public.course_locale) TO academy_reader;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION authoring.import_draft(actor_token text, payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $import$
DECLARE
  actor record;
  draft authoring.drafts%ROWTYPE;
  course_key uuid;
  course_slug text := payload->>'slug';
  digest text := encode(sha256(convert_to(payload::text, 'UTF8')), 'hex');
BEGIN
  SELECT * INTO actor FROM authoring.phase5_actor(actor_token);
  IF NOT FOUND THEN RAISE EXCEPTION 'Import access denied' USING ERRCODE = '42501'; END IF;
  IF jsonb_typeof(payload) IS DISTINCT FROM 'object' OR octet_length(payload::text) > 2300000
    OR course_slug IS NULL OR length(course_slug) > 80 OR course_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    OR jsonb_typeof(payload->'translations') IS DISTINCT FROM 'object'
    OR jsonb_typeof(payload->'modules') IS DISTINCT FROM 'array'
    OR jsonb_typeof(payload->'position') IS DISTINCT FROM 'number'
    OR payload - ARRAY['slug','position','translations','modules','quizzes','guidedLabs'] <> '{}'::jsonb
    OR jsonb_array_length(coalesce(payload->'quizzes','[]'::jsonb)) > 120
    OR EXISTS (SELECT FROM jsonb_array_elements(coalesce(payload->'quizzes','[]'::jsonb)) AS q
      CROSS JOIN LATERAL jsonb_array_elements(q->'questions') AS item WHERE item ? 'bankSource')
  THEN RAISE EXCEPTION 'Invalid imported document' USING ERRCODE = '22023'; END IF;

  INSERT INTO public.courses(slug) VALUES (course_slug)
    ON CONFLICT (slug) DO NOTHING RETURNING id INTO course_key;
  IF FOUND THEN
    INSERT INTO authoring.drafts (course_id, owner_id, document, last_import_digest)
      VALUES (course_key, actor.actor_id, payload, digest) RETURNING * INTO draft;
    RETURN jsonb_build_object('id', course_key, 'version', draft.edit_version, 'status', 'created');
  END IF;
  SELECT d.* INTO draft FROM authoring.drafts d JOIN public.courses c ON c.id = d.course_id
    WHERE c.slug = course_slug AND d.archived_at IS NULL FOR UPDATE OF d;
  IF NOT FOUND OR (actor.actor_role = 'INSTRUCTOR' AND draft.owner_id IS DISTINCT FROM actor.actor_id) THEN
    RAISE EXCEPTION 'Draft unavailable' USING ERRCODE = '42501';
  END IF;
  IF draft.last_import_digest IS NULL OR draft.last_import_digest IS DISTINCT FROM
    encode(sha256(convert_to(draft.document::text, 'UTF8')), 'hex') THEN
    RAISE EXCEPTION 'Existing draft has author edits' USING ERRCODE = '40001';
  END IF;
  IF draft.document = payload THEN
    RETURN jsonb_build_object('id', draft.course_id, 'version', draft.edit_version, 'status', 'unchanged');
  END IF;
  UPDATE authoring.drafts SET document = payload, last_import_digest = digest, edit_version = edit_version + 1
    WHERE course_id = draft.course_id RETURNING * INTO draft;
  RETURN jsonb_build_object('id', draft.course_id, 'version', draft.edit_version, 'status', 'updated');
END;
$import$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION authoring.course_command(actor_token text, command text, course_key uuid, payload jsonb, expected integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $command$
DECLARE
  actor_id text;
  actor_role identity.user_role;
  draft authoring.drafts%ROWTYPE;
  version_key uuid;
  publication_number integer;
  course_slug text;
  visibility text;
BEGIN
  SELECT u.id, u.role INTO actor_id, actor_role FROM identity."user" u
  JOIN identity.session s ON s.user_id = u.id
  WHERE s.token = actor_token AND s.expires_at > clock_timestamp()
    AND s.impersonated_by IS NULL AND NOT u.banned
  FOR SHARE OF s, u;
  IF NOT FOUND OR actor_role NOT IN ('OWNER', 'ADMIN', 'INSTRUCTOR') THEN
    RAISE EXCEPTION 'Authoring access denied' USING ERRCODE = '42501';
  END IF;

  IF command = 'list' THEN
    RETURN coalesce((
      SELECT jsonb_agg(jsonb_build_object('id', c.id, 'slug', c.slug,
        'translations', d.document->'translations') ORDER BY d.document->>'slug')
      FROM authoring.drafts d JOIN public.courses c ON c.id = d.course_id
      WHERE d.archived_at IS NULL AND (actor_role <> 'INSTRUCTOR' OR d.owner_id = actor_id)
    ), '[]'::jsonb);
  END IF;

  IF command = 'create' THEN
    IF payload->>'slug' IS NULL OR length(payload->>'slug') > 80
      OR payload->>'slug' !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN
      RAISE EXCEPTION 'Invalid slug' USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.courses (slug) VALUES (payload->>'slug') RETURNING id INTO course_key;
    INSERT INTO authoring.drafts (course_id, owner_id, document)
    VALUES (course_key, actor_id, jsonb_build_object('slug', payload->>'slug',
      'position', 0, 'translations', '{}'::jsonb, 'modules', '[]'::jsonb));
    RETURN jsonb_build_object('id', course_key);
  END IF;

  SELECT * INTO draft FROM authoring.drafts d WHERE d.course_id = course_key AND d.archived_at IS NULL FOR UPDATE;
  IF NOT FOUND OR (actor_role = 'INSTRUCTOR' AND draft.owner_id IS DISTINCT FROM actor_id) THEN
    RAISE EXCEPTION 'Course unavailable' USING ERRCODE = '42501';
  END IF;
  SELECT c.slug, CASE WHEN c.withdrawn_at IS NOT NULL THEN 'withdrawn'
    WHEN EXISTS (SELECT FROM public.course_versions v WHERE v.course_id = course_key AND v.published_at <= now())
    THEN 'published' ELSE 'draft' END
  INTO course_slug, visibility FROM public.courses c WHERE c.id = course_key;

  IF command = 'read' THEN
    RETURN jsonb_build_object('id', course_key, 'version', draft.edit_version, 'visibility', visibility, 'document', draft.document);
  END IF;

  IF expected IS DISTINCT FROM draft.edit_version THEN
    RAISE EXCEPTION 'Stale draft' USING ERRCODE = '40001';
  END IF;

  IF command = 'save' THEN
    IF payload IS NULL OR octet_length(payload::text) > 2300000
      OR payload->>'slug' IS NULL OR length(payload->>'slug') > 80
      OR payload->>'slug' !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
      OR jsonb_typeof(payload->'translations') IS DISTINCT FROM 'object'
      OR jsonb_typeof(payload->'modules') IS DISTINCT FROM 'array'
      OR jsonb_typeof(payload->'position') IS DISTINCT FROM 'number'
      OR jsonb_array_length(coalesce(payload->'quizzes','[]'::jsonb)) > 120 THEN
      RAISE EXCEPTION 'Invalid draft' USING ERRCODE = '22023';
    END IF;
    IF payload->>'slug' <> course_slug THEN
      IF EXISTS (SELECT FROM public.course_versions v WHERE v.course_id = course_key AND v.published_at IS NOT NULL) THEN
        RAISE EXCEPTION 'Published slug is fixed' USING ERRCODE = '22023';
      END IF;
      UPDATE public.courses SET slug = payload->>'slug' WHERE id = course_key;
    END IF;
    UPDATE authoring.drafts SET document = payload, edit_version = edit_version + 1 WHERE course_id = course_key;
  ELSIF command = 'publish' THEN
    IF NOT EXISTS (
      SELECT FROM jsonb_each(draft.document->'translations') t
      WHERE t.key IN ('ar','en') AND length(btrim(t.value->>'title')) > 0 AND length(btrim(t.value->>'summary')) > 0
    ) OR jsonb_array_length(draft.document->'modules') = 0 OR EXISTS (
      SELECT FROM jsonb_each(draft.document->'translations') t
      WHERE t.key IN ('ar','en')
        AND (coalesce(length(btrim(t.value->>'title')), 0) > 0 OR coalesce(length(btrim(t.value->>'summary')), 0) > 0)
        AND (coalesce(length(btrim(t.value->>'title')), 0) = 0
          OR coalesce(length(btrim(t.value->>'summary')), 0) = 0
          OR EXISTS (
            SELECT FROM jsonb_array_elements(draft.document->'modules') m(value)
            WHERE coalesce(length(btrim(m.value->'titles'->>t.key)), 0) = 0
              OR coalesce(jsonb_array_length(m.value->'lessons'), 0) = 0 OR EXISTS (
              SELECT FROM jsonb_array_elements(m.value->'lessons') l(value)
              WHERE coalesce(length(btrim(l.value->'titles'->>t.key)), 0) = 0
                OR coalesce(jsonb_array_length(l.value->'blocks'), 0) = 0 OR EXISTS (
                SELECT FROM jsonb_array_elements(l.value->'blocks') b(value)
                WHERE coalesce(length(btrim(b.value->'translations'->>t.key)), 0) = 0
                  OR coalesce(b.value->>'type', '') NOT IN ('paragraph','heading','code','callout','markdown')
              )
            )
          )
        )
    ) THEN
      RAISE EXCEPTION 'No publishable translation' USING ERRCODE = '22023';
    END IF;
    SELECT coalesce(max(v.revision), 0) + 1 INTO publication_number FROM public.course_versions v WHERE v.course_id = course_key;
    INSERT INTO public.course_versions (course_id, revision, published_at)
      VALUES (course_key, publication_number, clock_timestamp()) RETURNING id INTO version_key;
    INSERT INTO authoring.snapshots (version_id, document) VALUES (version_key, draft.document);
    INSERT INTO public.course_translations (version_id, locale, title, summary)
    SELECT version_key, t.key::public.course_locale, t.value->>'title', t.value->>'summary'
      FROM jsonb_each(draft.document->'translations') t
      WHERE t.key IN ('ar','en') AND length(btrim(t.value->>'title')) > 0 AND length(btrim(t.value->>'summary')) > 0;
    UPDATE public.courses SET withdrawn_at = NULL, catalog_position = (draft.document->>'position')::integer WHERE id = course_key;
    UPDATE authoring.drafts SET edit_version = edit_version + 1 WHERE course_id = course_key;
  ELSIF command IN ('unpublish', 'archive') THEN
    IF command = 'unpublish' AND visibility <> 'published' THEN
      RAISE EXCEPTION 'Course is not live' USING ERRCODE = '22023';
    END IF;
    SELECT v.id INTO version_key FROM public.course_versions v WHERE v.course_id = course_key AND v.published_at <= now()
      ORDER BY v.revision DESC LIMIT 1;
    UPDATE public.courses SET withdrawn_at = clock_timestamp() WHERE id = course_key;
    UPDATE authoring.drafts SET edit_version = edit_version + 1,
      archived_at = CASE WHEN command = 'archive' THEN clock_timestamp() ELSE NULL END WHERE course_id = course_key;
  ELSE
    RAISE EXCEPTION 'Unknown course command' USING ERRCODE = '22023';
  END IF;

  IF command <> 'save' THEN
    INSERT INTO authoring.events (course_id, version_id, actor_id, action) VALUES (course_key, version_key, actor_id, command);
  END IF;
  RETURN jsonb_build_object('id', course_key, 'version', draft.edit_version + 1);
END;
$command$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION authoring.guard_guided_templates() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $templates$
DECLARE
  labs jsonb := NEW.document->'guidedLabs';
  lab jsonb;
  language text;
BEGIN
  IF labs IS NULL THEN RETURN NEW; END IF;
  IF jsonb_typeof(labs) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Invalid Guided Labs' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(labs) > 100 OR EXISTS (
    SELECT FROM jsonb_array_elements(labs) entry GROUP BY entry->>'id' HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Invalid Guided Lab count or IDs' USING ERRCODE = '22023';
  END IF;
  FOR lab IN SELECT value FROM jsonb_array_elements(labs) LOOP
    IF jsonb_typeof(lab) IS DISTINCT FROM 'object'
      OR lab->>'labMode' IS DISTINCT FROM 'GUIDED'
      OR lab->>'id' IS NULL OR lab->>'id' !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      OR lab - ARRAY['id','labMode','titles','instructions','commands','starter','checkpoints','evidencePrompt'] <> '{}'::jsonb
      OR jsonb_typeof(lab->'titles') IS DISTINCT FROM 'object'
      OR jsonb_typeof(lab->'instructions') IS DISTINCT FROM 'object'
      OR jsonb_typeof(lab->'commands') IS DISTINCT FROM 'string'
      OR jsonb_typeof(lab->'starter') IS DISTINCT FROM 'string'
      OR jsonb_typeof(lab->'evidencePrompt') IS DISTINCT FROM 'object'
      OR jsonb_typeof(lab->'checkpoints') IS DISTINCT FROM 'array'
      OR length(lab->>'commands') > 12000 OR length(lab->>'starter') > 12000 THEN
      RAISE EXCEPTION 'Invalid Guided Lab template' USING ERRCODE = '22023';
    END IF;
    IF jsonb_array_length(lab->'checkpoints') > 30 OR EXISTS (
      SELECT FROM jsonb_array_elements(lab->'checkpoints') step
      WHERE jsonb_typeof(step) IS DISTINCT FROM 'object'
        OR step->>'id' IS NULL OR step->>'id' !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        OR step - ARRAY['id','labels'] <> '{}'::jsonb
        OR jsonb_typeof(step->'labels') IS DISTINCT FROM 'object'
    ) OR EXISTS (
      SELECT FROM jsonb_array_elements(lab->'checkpoints') step GROUP BY step->>'id' HAVING count(*) > 1
    ) THEN
      RAISE EXCEPTION 'Invalid Guided Lab checkpoints' USING ERRCODE = '22023';
    END IF;
    IF TG_TABLE_NAME = 'snapshots' THEN
      FOREACH language IN ARRAY ARRAY['ar','en'] LOOP
        IF coalesce(length(btrim(lab->'titles'->>language)), 0) = 0
          OR coalesce(length(btrim(lab->'instructions'->>language)), 0) = 0
          OR jsonb_array_length(lab->'checkpoints') = 0 OR EXISTS (
            SELECT FROM jsonb_array_elements(lab->'checkpoints') step
            WHERE coalesce(length(btrim(step->'labels'->>language)), 0) = 0
          ) THEN
          RAISE EXCEPTION 'Incomplete Guided Lab translation' USING ERRCODE = '22023';
        END IF;
      END LOOP;
    END IF;
  END LOOP;
  RETURN NEW;
END;
$templates$;
