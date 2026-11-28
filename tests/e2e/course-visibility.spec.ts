import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { builderCopy } from '../../src/features/authoring/copy';
import type { CourseDocument } from '../../src/features/authoring/policy';
import { learningCopy } from '../../src/features/learning/copy';
import { locales, type Locale } from '../../src/i18n/locales';
import { createTestLearner } from './test-accounts';
import { applyTheme, themeCases } from './theme-cases';

const origin = 'http://127.0.0.1:3100';
const viewports = [{ width: 390, height: 844 }, { width: 1280, height: 800 }, { width: 1440, height: 900 }];
const en = learningCopy('en');
const ar = learningCopy('ar');
const studioEn = builderCopy('en');

function post(request: APIRequestContext, path: string, data: object) {
  return request.post(path, { headers: { Origin: origin }, data });
}

async function signIn(page: Page, email: string, password: string) {
  expect((await post(page.request, '/api/auth/sign-in/email', { email, password })).status()).toBe(200);
}

function editions(slug: string) {
  const moduleId = randomUUID();
  const lessonId = randomUUID();
  const blockId = randomUUID();
  const first: CourseDocument = {
    slug, position: 0, translations: { en: { title: 'Editing a training file', summary: 'English edition' } },
    modules: [{ id: moduleId, titles: { en: 'Examine a training file' }, lessons: [
      { id: lessonId, titles: { en: 'Inspect the file' }, blocks: [{ id: blockId, type: 'code', translations: { en: 'ls -l' } }] },
    ] }],
  };
  const second: CourseDocument = {
    slug, position: 0,
    translations: {
      en: { title: 'Editing a training file', summary: 'Expanded edition' },
      ar: { title: 'تعديل ملف تدريب', summary: 'نسخة فيها درس ومعمل للمراجعة.' },
    },
    modules: [{ id: moduleId, titles: { en: 'Examine a training file', ar: 'افحص ملف التدريب' }, lessons: [
      { id: lessonId, titles: { en: 'Inspect the file', ar: 'بص على الملف' },
        blocks: [{ id: blockId, type: 'code', translations: { en: 'stat training.txt', ar: 'stat training.txt' } }] },
      { id: randomUUID(), titles: { en: 'Compare file modes', ar: 'قارن صلاحيات الملفات' },
        blocks: [{ id: randomUUID(), type: 'code', translations: { en: 'ls -l', ar: 'ls -l' } }] },
    ] }],
    quizzes: [{ id: randomUUID(), titles: { en: 'File check', ar: 'مراجعة الملف' }, questions: [{
      id: randomUUID(), correct: 0, translations: {
        en: { prompt: 'Which command inspects file metadata?', choices: ['stat', 'pwd'] },
        ar: { prompt: 'أنهي أمر بيعرض بيانات الملف؟', choices: ['stat', 'pwd'] },
      },
    }] }],
    guidedLabs: [{ id: randomUUID(), labMode: 'GUIDED', titles: { en: 'Inspect metadata', ar: 'افحص بيانات الملف' },
      instructions: { en: 'Read the training file metadata.', ar: 'اقرا بيانات ملف التدريب.' }, commands: 'stat training.txt',
      starter: '', checkpoints: [{ id: randomUUID(), labels: { en: 'Find the file mode', ar: 'حدد صلاحيات الملف' } }],
      evidencePrompt: {},
    }],
  };
  return { first, second, lessonId };
}

async function layoutMatrix(locale: Locale, views: { page: Page; route: string; code?: boolean }[]) {
  for (const theme of themeCases) {
    for (const { page, route, code } of views) {
      await applyTheme(page, theme);
      expect((await page.goto(route))?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme.colorScheme);
      if (code) await expect(page.locator('#current-lesson pre')).toHaveAttribute('dir', 'ltr');
      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        await page.evaluate(async () => { await document.fonts.ready; });
        expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(viewport.width);
      }
    }
  }
}

test.skip(process.env.PHASE4_TEST !== '1', 'Uses the isolated authoring and learner database');

test('publishing and republishing keep catalog and learner editions distinct, with a link to the enrolled language', async ({ browser, page, request }) => {
  test.setTimeout(150_000);
  const password = process.env.AUTH_TEST_OWNER_PASSWORD;
  if (!password) throw new Error('Missing isolated Owner credentials');
  const slug = 'visibility-' + randomUUID();
  const { first, second, lessonId } = editions(slug);
  const owner = await browser.newPage();
  const newLearner = await browser.newPage();
  try {
    const learner = await createTestLearner();
    const newcomer = await createTestLearner();
    await signIn(page, learner.email, learner.password);
    await signIn(owner, 'owner@example.test', password);
    const created = await post(owner.request, '/api/authoring', { operation: 'create', slug });
    expect(created.status()).toBe(200);
    const { id } = await created.json();
    expect((await post(owner.request, '/api/authoring', { operation: 'save', id, version: 1, document: first })).status()).toBe(200);
    await owner.goto(`/en/builder?id=${id}`);
    await expect(owner.getByText(studioEn.draftPrivate, { exact: true })).toBeVisible();
    for (const locale of locales) expect((await request.get(`/${locale}/courses/${slug}`)).status()).toBe(404);

    await owner.getByRole('button', { name: studioEn.publish, exact: true }).click();
    await expect(owner.getByText(studioEn.catalogRevision(1), { exact: true })).toBeVisible();
    await page.goto(`/en/courses/${slug}`);
    await page.getByRole('button', { name: en.enroll, exact: true }).click();
    await expect(page).toHaveURL(/\/en\/learning\?id=/);
    const pinnedId = new URL(page.url()).searchParams.get('id');
    expect(pinnedId).toBeTruthy();
    await page.getByRole('button', { name: en.complete, exact: true }).click();
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '100');

    expect((await post(owner.request, '/api/authoring', { operation: 'save', id, version: 3, document: second })).status()).toBe(200);
    await owner.goto(`/ar/builder?id=${id}`);
    const studioAr = builderCopy('ar');
    await expect(owner.getByText(studioAr.draftAhead, { exact: true })).toBeVisible();
    expect((await request.get(`/ar/courses/${slug}`)).status()).toBe(404);
    await page.goto(`/en/courses/${slug}`);
    await expect(page.getByText('English edition', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: en.continueCourse, exact: true })).toHaveAttribute('href', `/en/learning?id=${pinnedId}`);

    await owner.getByRole('button', { name: studioAr.republish, exact: true }).click();
    await expect(owner.getByText(studioAr.catalogRevision(2), { exact: true })).toBeVisible();
    await expect(owner.getByText(studioAr.draftAhead, { exact: true })).toHaveCount(0);
    for (const locale of locales) {
      await page.goto(`/${locale}/courses`);
      await expect(page.getByRole('link', { name: second.translations[locale]?.title, exact: true })).toBeVisible();
    }

    await page.goto(`/ar/courses/${slug}`);
    await expect(page.getByText(ar.publicationRevision(2), { exact: true })).toBeVisible();
    await expect(page.getByText(ar.enrollmentRevision(1), { exact: true })).toBeVisible();
    await expect(page.getByText(ar.enrollmentLanguageUnavailable, { exact: true })).toBeVisible();
    await page.goto(`/ar/learning?id=${pinnedId}&lesson=${lessonId}`);
    const alternate = page.getByRole('link', { name: ar.continueEnglish, exact: true });
    await expect(alternate).toHaveAttribute('hreflang', 'en');
    await alternate.press('Enter');
    await expect(page).toHaveURL(`/en/learning?id=${pinnedId}&lesson=${lessonId}`);
    await expect(page.locator('#current-lesson pre')).toHaveText('ls -l');
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '100');
    await expect(page.getByRole('heading', { name: 'File check' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Inspect metadata' })).toHaveCount(0);

    await page.goto(`/ar/courses/${slug}`);
    await page.getByRole('link', { name: 'قارن صلاحيات الملفات', exact: true }).click();
    await expect(page.getByText(en.lessonOutsideEnrollment)).toBeVisible();
    await expect(page.locator('#current-lesson pre')).toHaveText('ls -l');
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '100');

    await signIn(newLearner, newcomer.email, newcomer.password);
    expect((await newLearner.request.get(`/api/learning?locale=en&id=${pinnedId}`)).status()).toBe(403);
    await newLearner.goto(`/ar/courses/${slug}`);
    await newLearner.getByRole('button', { name: ar.enroll, exact: true }).click();
    await expect(newLearner).toHaveURL(/\/ar\/learning\?id=/);
    const newId = new URL(newLearner.url()).searchParams.get('id');
    expect(newId).toBeTruthy();
    for (const locale of locales) {
      const route = `/${locale}/learning?id=${newId}&lesson=${lessonId}`;
      await layoutMatrix(locale, [
        { page, route: `/${locale}/courses/${slug}` },
        { page: newLearner, route, code: true },
        { page: owner, route: `/${locale}/builder?id=${id}` },
      ]);
      await expect(newLearner.getByText(learningCopy(locale).enrollmentRevision(2), { exact: true })).toBeVisible();
      await expect(newLearner.locator('#current-lesson pre')).toHaveText('stat training.txt');
      await expect(newLearner.getByRole('heading', { name: second.quizzes?.[0].titles[locale], exact: true })).toBeVisible();
      await expect(newLearner.getByRole('heading', { name: second.guidedLabs?.[0].titles[locale], exact: true })).toBeVisible();
    }
  } finally {
    await Promise.all([owner.close(), newLearner.close()]);
  }
});
