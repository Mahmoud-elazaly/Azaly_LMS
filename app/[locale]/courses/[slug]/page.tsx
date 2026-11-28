import Link from 'next/link';
import { notFound } from 'next/navigation';
import { readPublicCourse } from '@/db/public-catalog';
import { direction, isLocale } from '@/i18n/locales';
import { copy } from '@/i18n/messages';
import { currentPrincipal } from '@/features/identity/session';
import { findEnrollmentAccess } from '@/features/learning/service';
import { learningCopy } from '@/features/learning/copy';
import { CourseSyllabus } from '../../../_components/course-syllabus';
import { AccountIcon } from '../../../_components/account-icon';
import { EnrollmentLink } from '../../../_components/enrollment-link';
import { EnrollButton } from '../../../_components/learning';

export const dynamic = 'force-dynamic';

export default async function Course({ params }: PageProps<'/[locale]/courses/[slug]'>) {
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
  const access = course && principal?.role === 'STUDENT'
    ? await findEnrollmentAccess({ slug: course.slug }).catch(() => undefined)
    : null;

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
        href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/courses/${course.slug}`)}`}>
        {labels.signInToEnroll}
      </Link>}
      {principal?.role === 'STUDENT' && (access === null ? <EnrollButton slug={course.slug} locale={locale} />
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
              aria-current={language === locale ? 'page' : undefined} href={`/${language}/courses/${course.slug}`}>
              {copy(language)('localeName')}
            </Link>
          </li>)}
        </ul>
      </nav>
    </header>
    {course.syllabus && <CourseSyllabus syllabus={course.syllabus} locale={locale} />}</> : <><h1>{t('courses')}</h1><p role="alert">{t('unavailable')}</p></>}
  </article>;
}
