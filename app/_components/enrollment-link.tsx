import Link from 'next/link';
import { selectedCoursePath } from '@/features/identity/return-path';
import { learningCopy } from '@/features/learning/copy';
import { enrollmentLocale } from '@/features/learning/policy';
import type { EnrollmentAccess } from '@/features/learning/service';
import type { Locale } from '@/i18n/locales';

export function EnrollmentLink({ access, locale, lesson }: {
  access: EnrollmentAccess; locale: Locale; lesson?: string;
}) {
  const target = enrollmentLocale(access.languages, locale);
  if (!target) return null;
  const text = learningCopy(locale);
  const label = target === locale ? text.continueCourse : target === 'ar' ? text.continueArabic : text.continueEnglish;
  return <Link className="identity-button primary-action course-landing-action"
    href={selectedCoursePath(target, 'learning', access.id, lesson)} hrefLang={target}>{label}</Link>;
}
