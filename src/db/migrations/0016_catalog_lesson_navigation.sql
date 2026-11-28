CREATE OR REPLACE FUNCTION public.course_syllabus(version_key uuid, language public.course_locale)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $syllabus$
  SELECT jsonb_build_object(
    'modules', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'title', m.entry->'titles'->>language::text,
        'lessons', coalesce((
          SELECT jsonb_agg(jsonb_build_object(
            'id', l.entry->>'id', 'title', l.entry->'titles'->>language::text
          ) ORDER BY l.position)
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
