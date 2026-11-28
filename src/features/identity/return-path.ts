import { z } from 'zod';
import { isLabTemplateVersion, realLabHref } from '../real-lab/catalog';
import type { Locale } from '../../i18n/locales';

const destinations = new Set(['dashboard', 'profile', 'admin', 'admin/users', 'admin/reports', 'instructor', 'student',
  'builder', 'learning', 'workbench', 'real-lab', 'question-bank', 'guided-reviews', 'knowledge-graph', 'mastery']);

export function selectedCoursePath(locale: Locale, page: 'builder' | 'learning', id: unknown, lesson?: unknown, view?: unknown) {
  const base = `/${locale}/${page}`;
  const selection = z.uuid().safeParse(id);
  if (!selection.success) return base;
  const lessonId = z.uuid().safeParse(lesson);
  const preview = page === 'builder' && lessonId.success && view === 'preview' ? '&view=preview' : '';
  return `${base}?id=${selection.data}${lessonId.success ? `&lesson=${lessonId.data}` : ''}${preview}`;
}

const courseSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function courseLessonPath(locale: Locale, slug: string, lesson: unknown) {
  if (!courseSlug.test(slug)) return `/${locale}/courses`;
  const base = `/${locale}/courses/${slug}`;
  const selection = z.uuid().safeParse(lesson);
  return selection.success ? `${base}?lesson=${selection.data}` : base;
}

export function returnPath(locale: Locale, value: unknown) {
  const fallback = `/${locale}/dashboard`;
  const prefix = `/${locale}/`;
  if (typeof value !== 'string' || !value.startsWith(prefix)) return fallback;
  const path = value.slice(prefix.length);
  if (destinations.has(path) || /^courses\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path)) return value;
  const course = /^courses\/([^/?#]+)\?lesson=([^&?#]+)$/.exec(path);
  if (course && courseLessonPath(locale, course[1], course[2]) === value) return value;
  if (path.startsWith('real-lab?')) {
    const version = new URLSearchParams(path.slice('real-lab?'.length)).get('template');
    if (isLabTemplateVersion(version) && realLabHref(locale, version) === value) return value;
  }
  const match = /^(builder|learning)\?id=([^&?#]+)(?:&lesson=([^&?#]+))?(?:&view=(preview))?$/.exec(path);
  if (match && (match[1] === 'builder' || match[1] === 'learning') &&
      selectedCoursePath(locale, match[1], match[2], match[3], match[4]) === value) return value;
  return fallback;
}
