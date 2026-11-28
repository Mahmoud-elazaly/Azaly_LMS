CREATE FUNCTION authoring.studio_course(actor_token text, course_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $studio$
DECLARE
  draft jsonb;
BEGIN
  draft := authoring.course_command(actor_token, 'read', course_key, NULL, NULL);
  RETURN draft || jsonb_build_object('publication', (
    SELECT jsonb_build_object('revision', v.revision, 'matchesDraft',
      s.document IS NOT DISTINCT FROM (draft->'document'))
    FROM public.course_versions v
    LEFT JOIN authoring.snapshots s ON s.version_id = v.id
    WHERE v.course_id = course_key AND v.published_at <= now()
    ORDER BY v.revision DESC LIMIT 1
  ));
END;
$studio$;
REVOKE ALL ON FUNCTION authoring.studio_course(text, uuid) FROM PUBLIC;
GRANT CREATE ON SCHEMA authoring TO academy_authoring_definer;
ALTER FUNCTION authoring.studio_course(text, uuid) OWNER TO academy_authoring_definer;
REVOKE CREATE ON SCHEMA authoring FROM academy_authoring_definer;
GRANT EXECUTE ON FUNCTION authoring.studio_course(text, uuid) TO academy_authoring_runtime;
--> statement-breakpoint
CREATE FUNCTION learning.enrollment_access(actor_token text, course_slug text, enrollment_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $access$
DECLARE
  actor text;
BEGIN
  SELECT u.id INTO actor FROM identity."user" u JOIN identity.session s ON s.user_id = u.id
  WHERE s.token = actor_token AND s.expires_at > clock_timestamp() AND s.impersonated_by IS NULL
    AND NOT u.banned AND u.role = 'STUDENT'
  FOR SHARE OF s, u;
  IF NOT FOUND THEN RAISE EXCEPTION 'Student access denied' USING ERRCODE = '42501'; END IF;
  IF (course_slug IS NULL) = (enrollment_key IS NULL) THEN
    RAISE EXCEPTION 'Select a single enrollment lookup key' USING ERRCODE = '22023';
  END IF;

  RETURN (
    SELECT jsonb_build_object('id', e.id, 'revision', v.revision, 'languages', ARRAY(
      SELECT t.locale FROM public.course_translations t WHERE t.version_id = v.id ORDER BY t.locale
    ))
    FROM learning.enrollments e
    JOIN public.courses c ON c.id = e.course_id
    JOIN public.course_versions v ON v.id = e.version_id
    WHERE e.student_id = actor AND
      (e.id = enrollment_key OR c.slug = course_slug)
  );
END;
$access$;
REVOKE ALL ON FUNCTION learning.enrollment_access(text, text, uuid) FROM PUBLIC;
GRANT CREATE ON SCHEMA learning TO academy_learner_definer;
ALTER FUNCTION learning.enrollment_access(text, text, uuid) OWNER TO academy_learner_definer;
REVOKE CREATE ON SCHEMA learning FROM academy_learner_definer;
GRANT EXECUTE ON FUNCTION learning.enrollment_access(text, text, uuid) TO academy_learner_runtime;
