import { and, desc, eq, isNull, isNotNull, lte, sql } from 'drizzle-orm';
import { database } from '@/db/client';
import { courses, courseTranslations, courseVersions } from '@/db/schema';
import type { Locale } from '@/i18n/locales';

export async function readPublicCatalog(locale: Locale, slug?: string) {
  const db = database();
  const latest = db.selectDistinctOn([courseVersions.courseId], {
    id: courseVersions.id,
    courseId: courseVersions.courseId,
    revision: courseVersions.revision,
  }).from(courseVersions)
    .where(and(isNotNull(courseVersions.publishedAt), lte(courseVersions.publishedAt, new Date())))
    .orderBy(courseVersions.courseId, desc(courseVersions.revision))
    .as('latest');

  return db.select({
    slug: courses.slug,
    revision: latest.revision,
    title: courseTranslations.title,
    summary: courseTranslations.summary,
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
