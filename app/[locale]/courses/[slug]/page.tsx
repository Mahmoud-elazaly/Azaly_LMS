import Link from 'next/link';
import { notFound } from 'next/navigation';
import { readPublicCatalog } from '@/db/public-catalog';
import { direction, isLocale } from '@/i18n/locales';
import { copy } from '@/i18n/messages';
import { currentPrincipal } from '@/features/identity/session';
import { findEnrollmentAccess } from '@/features/learning/service';
import { learningCopy } from '@/features/learning/copy';
import { AccountIcon } from '../../../_components/account-icon';
import { EnrollmentLink } from '../../../_components/enrollment-link';
import { EnrollButton } from '../../../_components/learning';

export const dynamic = 'force-dynamic';

export default async function Course({ params }: PageProps<'/[locale]/courses/[slug]'>) {
  const { locale, slug } = await params;
  if (!isLocale(locale) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) notFound();
  const t = copy(locale);
  const courses = await readPublicCatalog(locale, slug).catch(() => {
    console.error('Could not load public course details.');
    return null;
  });
  if (courses && !courses.length) notFound();
  const course = courses?.[0];
  const principal = await currentPrincipal().catch(() => null);
  const labels = learningCopy(locale);
  const access = course && principal?.role === 'STUDENT'
    ? await findEnrollmentAccess({ slug: course.slug }).catch(() => undefined)
    : null;

  return <article className="page-copy">
    <Link href={`/${locale}/courses`}>{t('back')}</Link>
    {course ? <header className="notice course-landing">
      <div className="course-landing-identity">
        <span className="card-icon"><AccountIcon name="book" /></span>
        <bdi className="course-slug" dir="ltr" translate="no">{course.slug}</bdi>
      </div>
      <h1>{course.title}</h1>
      <p>{course.summary}</p>
      <p>{labels.publicationRevision(course.revision)}</p>
      <div className="course-landing-languages">
        <h2>{labels.courseLanguages}</h2>
        <ul className="workspace-metadata">
          {course.languages.map((language) => <li key={language}>
            <bdi className="workspace-chip" lang={language} dir={direction(language)}>{copy(language)('localeName')}</bdi>
          </li>)}
        </ul>
      </div>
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
    </header> : <><h1>{t('courses')}</h1><p role="alert">{t('unavailable')}</p></>}
  </article>;
}
