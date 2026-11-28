import { and, desc, eq, isNull, isNotNull, lte, sql } from 'drizzle-orm';
import { database } from '@/db/client';
import { courses, courseTranslations, courseVersions } from '@/db/schema';
import type { Locale } from '@/i18n/locales';

export type SyllabusLesson = { id: string | null; title: string };

export type CourseSyllabus = {
  modules: { title: string; lessons: SyllabusLesson[] }[];
  quizzes: string[];
  guidedLabs: string[];
};

export async function readPublicCatalog(locale: Locale) {
  return catalogQuery(locale);
}

export async function readPublicCourse(locale: Locale, slug: string) {
  const [course] = await catalogQuery(locale, slug);
  return course ?? null;
}

function catalogQuery(locale: Locale, slug?: string) {
  const db = database();
  const latest = db.selectDistinctOn([courseVersions.courseId], {
    id: courseVersions.id,
    courseId: courseVersions.courseId,
    revision: courseVersions.revision,
  }).from(courseVersions)
    .where(and(isNotNull(courseVersions.publishedAt), lte(courseVersions.publishedAt, sql`now()`)))
    .orderBy(courseVersions.courseId, desc(courseVersions.revision))
    .as('latest');

  return db.select({
    slug: courses.slug,
    revision: latest.revision,
    title: courseTranslations.title,
    summary: courseTranslations.summary,
    syllabus: slug === undefined ? sql<null>`null`
      : sql<CourseSyllabus | null>`public.course_syllabus(${latest.id}, ${courseTranslations.locale})`,
    languages: sql<Locale[]>`(select array_agg(available.locale::text order by available.locale)
      from ${courseTranslations} as available where available.version_id = ${latest.id})`,
  }).from(courses)
    .innerJoin(latest, eq(latest.courseId, courses.id))
    .innerJoin(courseTranslations, and(
      eq(courseTranslations.versionId, latest.id),
      eq(courseTranslations.locale, locale),
    ))
    .where(and(isNull(courses.withdrawnAt), slug === undefined ? undefined : eq(courses.slug, slug)))
    .orderBy(courses.catalogPosition, courses.slug);
}
