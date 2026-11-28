import Link from 'next/link';
import { z } from 'zod';
import type { CourseSyllabus as Syllabus } from '@/db/public-catalog';
import { learningCopy } from '@/features/learning/copy';
import type { Locale } from '@/i18n/locales';

function Titles({ titles }: { titles: string[] }) {
  return <ol>{titles.map((title, index) => <li key={index}><bdi>{title}</bdi></li>)}</ol>;
}

export function CourseSyllabus({ syllabus, locale, lessonHref }: {
  syllabus: Syllabus; locale: Locale; lessonHref?: (id: string) => string;
}) {
  const text = learningCopy(locale);
  const { modules, guidedLabs, quizzes } = syllabus;
  const number = new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en');
  const counts = [
    [text.syllabusModules, modules.length],
    [text.syllabusLessons, modules.reduce((sum, module) => sum + module.lessons.length, 0)],
    [text.labWorkspace, guidedLabs.length],
    [text.quizzes, quizzes.length],
  ] as const;

  return <section className="notice course-landing course-syllabus" aria-labelledby="course-syllabus">
    <h2 id="course-syllabus">{text.syllabus}</h2>
    <dl className="course-syllabus-counts">
      {counts.map(([label, count]) => <div key={label}>
        <dt>{label}</dt><dd>{number.format(count)}</dd>
      </div>)}
    </dl>
    <div className="course-syllabus-modules">
      {modules.map((module, index) => <details className="syllabus-disclosure" key={index} open={index === 0}>
        <summary><bdi>{module.title}</bdi> <span>{number.format(module.lessons.length)} · {text.syllabusLessons}</span></summary>
        <ol className="syllabus-lessons">
          {module.lessons.map(({ id, title }, index) => <li key={id ?? index}>
            {lessonHref && id && z.uuid().safeParse(id).success
              ? <Link href={lessonHref(id)} prefetch={false}><bdi>{title}</bdi></Link>
              : <bdi>{title}</bdi>}
          </li>)}
        </ol>
      </details>)}
    </div>
    {guidedLabs.length > 0 && <details className="syllabus-disclosure">
      <summary>{text.labWorkspace}</summary>
      <Titles titles={guidedLabs} />
    </details>}
    {quizzes.length > 0 && <details className="syllabus-disclosure">
      <summary>{text.quizzes}</summary>
      <Titles titles={quizzes} />
    </details>}
  </section>;
}
