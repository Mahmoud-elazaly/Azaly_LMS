'use client';

import { useState, type ReactNode } from 'react';
import { learningCopy } from '@/features/learning/copy';
import { direction, type Locale } from '@/i18n/locales';

type Item = { id: string; title: string };
export type OutlineModule = Item & { lessons: Item[] };

export function CourseOutline({ locale, contentLocale = locale, modules, activeModule, activeLesson, onLesson, onModule, disabled, children }: {
  locale: Locale;
  contentLocale?: Locale;
  modules: OutlineModule[];
  activeModule?: string;
  activeLesson?: string;
  onLesson: (moduleId: string, lessonId: string) => void;
  onModule?: (moduleId: string) => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const name = learningCopy(locale).outline;
  const query = search.trim().toLocaleLowerCase(contentLocale);
  const matches = (title: string) => title.toLocaleLowerCase(contentLocale).includes(query);
  const filtered = modules.flatMap((module) => {
    if (matches(module.title)) return [module];
    const lessons = module.lessons.filter((lesson) => matches(lesson.title));
    return lessons.length > 0 ? [{ ...module, lessons }] : [];
  });

  return <nav className="curriculum-outline" aria-label={name}>
    {children}
    <label>{locale === 'ar' ? 'ابحث في المنهج' : 'Search curriculum'}
      <input name="curriculum-search" type="search" autoComplete="off" value={search} onChange={(event) => {
        setSearch(event.target.value);
        setExpanded({});
      }} />
    </label>
    {query && !filtered.length && <p role="status">{locale === 'ar' ? 'مفيش نتايج للبحث ده.' : 'No matching modules or lessons.'}</p>}
    {filtered.map((module) => {
      const open = expanded[module.id] ?? (Boolean(query) || module.id === activeModule ||
        module.lessons.some((lesson) => lesson.id === activeLesson));
      return <details key={module.id} open={open}>
        <summary onClick={(event) => {
          event.preventDefault();
          setExpanded((current) => ({ ...current, [module.id]: !open }));
        }}><bdi lang={contentLocale} dir={direction(contentLocale)}>{module.title}</bdi></summary>
        <ul>
          {onModule && <li><button type="button" aria-pressed={module.id === activeModule && !activeLesson}
            disabled={disabled} onClick={() => onModule(module.id)}>
            {locale === 'ar' ? 'إعدادات الوحدة' : 'Module settings'}
          </button></li>}
          {module.lessons.map((lesson) => <li key={lesson.id}><button type="button" aria-pressed={lesson.id === activeLesson}
            disabled={disabled} onClick={() => onLesson(module.id, lesson.id)} lang={contentLocale} dir={direction(contentLocale)}>
            {lesson.title}
          </button></li>)}
        </ul>
      </details>;
    })}
  </nav>;
}
