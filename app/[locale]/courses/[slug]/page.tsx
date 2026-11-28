import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { readPublicCourse } from '@/db/public-catalog';
import { direction, isLocale } from '@/i18n/locales';
import { copy } from '@/i18n/messages';
import { z } from 'zod';
import { listCourses } from '@/features/authoring/service';
import { authorRoles } from '@/features/authoring/policy';
import { courseLessonPath, selectedCoursePath } from '@/features/identity/return-path';
import { enrollmentLocale } from '@/features/learning/policy';
import { currentPrincipal } from '@/features/identity/session';
import { findEnrollmentAccess } from '@/features/learning/service';
import { learningCopy } from '@/features/learning/copy';
import { CourseSyllabus } from '../../../_components/course-syllabus';
import { AccountIcon } from '../../../_components/account-icon';
import { EnrollmentLink } from '../../../_components/enrollment-link';
import { EnrollButton } from '../../../_components/learning';

export const dynamic = 'force-dynamic';

export default async function Course({ params, searchParams }: PageProps<'/[locale]/courses/[slug]'>) {
  const { locale, slug } = await params;
  if (!isLocale(locale) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) notFound();
  const t = copy(locale);
  const course = await readPublicCourse(locale, slug).catch(() => {
    console.error('Could not load public course details.');
    return undefined;
  });
  if (course === null) notFound();
  const principal = await currentPrincipal().catch(() => null);
  const labels = learningCopy(locale);
  const { lesson } = await searchParams;
  if (lesson !== undefined && !z.uuid().safeParse(lesson).success) notFound();
  const selected = typeof lesson === 'string'
    ? course?.syllabus?.modules.flatMap((module) => module.lessons).find(({ id }) => id === lesson)
    : undefined;
  if (course && lesson && !selected) notFound();
  const access = course && principal?.role === 'STUDENT'
    ? await findEnrollmentAccess({ slug: course.slug }).catch(() => undefined)
    : null;
  const staffCourse = course?.syllabus && principal && authorRoles.some((role) => role === principal.role)
    ? await listCourses().then((entries) => entries.find((entry) => entry.slug === slug)).catch(() => undefined)
    : undefined;
  const enrolledLocale = access && enrollmentLocale(access.languages, locale);
  const openSelected = staffCourse
    ? (id: string) => selectedCoursePath(locale, 'builder', staffCourse.id, id, 'preview')
    : access && enrolledLocale ? (id: string) => selectedCoursePath(enrolledLocale, 'learning', access.id, id)
      : undefined;
  const login = (lessonId?: string) => `/${locale}/login?next=${encodeURIComponent(courseLessonPath(locale, slug, lessonId))}`;
  const lessonHref = openSelected ?? (!principal ? login : principal.role === 'STUDENT' && access === null
    ? (id: string) => courseLessonPath(locale, slug, id) : undefined);
  if (openSelected && selected?.id) redirect(openSelected(selected.id));

  return <article className="page-copy">
    <Link href={`/${locale}/courses`}>{t('back')}</Link>
    {course ? <><header className="notice course-landing">
      <div className="course-landing-identity">
        <span className="card-icon"><AccountIcon name="book" /></span>
        <bdi className="course-slug" dir="ltr" translate="no">{course.slug}</bdi>
      </div>
      <h1>{course.title}</h1>
      <p>{course.summary}</p>
      <p>{labels.publicationRevision(course.revision)}</p>
      {!principal && <Link className="identity-button primary-action course-landing-action"
        href={login(selected?.id ?? undefined)}>
        {labels.signInToEnroll}
      </Link>}
      {staffCourse && <p>{labels.studioLessonLinks}</p>}
      {selected && <p>{labels.selectedLesson} <bdi>{selected.title}</bdi></p>}
      {principal?.role === 'STUDENT' && (access === null ? <EnrollButton slug={course.slug} locale={locale} lessonId={selected?.id ?? undefined} />
        : access === undefined ? <p role="alert">{labels.unavailable}</p> : <>
          <p>{labels.enrollmentRevision(access.revision)}</p>
          {!access.languages.includes(locale) && <p>{labels.enrollmentLanguageUnavailable}</p>}
          <EnrollmentLink access={access} locale={locale} />
        </>)}
      <nav className="course-landing-languages" aria-labelledby="course-languages">
        <h2 id="course-languages">{labels.courseLanguages}</h2>
        <ul className="workspace-metadata">
          {course.languages.map((language) => <li key={language}>
            <Link className="workspace-chip" lang={language} dir={direction(language)} hrefLang={language}
              aria-current={language === locale ? 'page' : undefined} href={courseLessonPath(language, course.slug, selected?.id)}>
              {copy(language)('localeName')}
            </Link>
          </li>)}
        </ul>
      </nav>
    </header>
    {course.syllabus && <CourseSyllabus syllabus={course.syllabus} locale={locale} lessonHref={lessonHref} />}</> : <><h1>{t('courses')}</h1><p role="alert">{t('unavailable')}</p></>}
  </article>;
}
