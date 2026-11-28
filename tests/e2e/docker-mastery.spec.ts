import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { Pool } from 'pg';
import { readDatabaseUrl } from '../../src/db/env';
import { importCourseDraft } from '../../src/db/course-import';
import { prepareCourseImport } from '../../src/features/importer/course';
import { learningCopy } from '../../src/features/learning/copy';
import { locales } from '../../src/i18n/locales';
import { dockerMasteryCourseZip } from '../fixtures/docker-mastery';
import { createTestLearner } from './test-accounts';
import { applyTheme, themeCases } from './theme-cases';

const origin = 'http://127.0.0.1:3100';
const viewports = [{ width: 390, height: 844 }, { width: 1280, height: 800 }, { width: 1440, height: 900 }];

test.skip(process.env.PHASE4_TEST !== '1', 'Uses the isolated authoring and learner database');

test('imports, publishes and starts the unified Docker Mastery course in both languages', async ({ browser, page, request }) => {
  test.setTimeout(150_000);
  const owner = await browser.newPage();
  const database = new Pool({ connectionString: readDatabaseUrl() });
  const fixture = await mkdtemp(join(tmpdir(), 'docker-mastery-'));
  try {
    const session = await owner.request.post('/api/auth/sign-in/email', {
      headers: { Origin: origin }, data: { email: 'owner@example.test', password: process.env.AUTH_TEST_OWNER_PASSWORD },
    });
    expect(session.status()).toBe(200);
    const { rows: [actor] } = await database.query<{ token: string }>(`
      SELECT s.token FROM identity.session s JOIN identity."user" u ON u.id=s.user_id
      WHERE u.email='owner@example.test' AND s.expires_at > now() ORDER BY s.updated_at DESC, s.id LIMIT 1
    `);
    expect(actor).toBeDefined();
    const path = join(fixture, 'course.zip');
    await writeFile(path, dockerMasteryCourseZip());
    const { document: course, warnings } = await prepareCourseImport(path);
    expect(warnings).toEqual([]);
    expect(course.modules).toHaveLength(7);
    expect(course.modules.flatMap((module) => module.lessons)).toHaveLength(19);
    expect(course.quizzes).toHaveLength(19);
    expect(course.quizzes?.flatMap((quiz) => quiz.questions)).toHaveLength(95);
    expect(course.guidedLabs).toHaveLength(24);
    const draft = await importCourseDraft(course, actor.token);
    expect(draft.status).toBe('created');
    expect((await request.get('/en/courses/docker-mastery')).status()).toBe(404);
    const published = await owner.request.post('/api/authoring', {
      headers: { Origin: origin }, data: { operation: 'publish', id: draft.id, version: draft.version },
    });
    expect(published.status()).toBe(200);
    expect((await importCourseDraft(course, actor.token)).status).toBe('unchanged');

    const targetLesson = course.modules[0].lessons[1];
    await page.goto('/ar/courses/docker-mastery');
    await page.getByRole('link', { name: targetLesson.titles.ar, exact: true }).press('Enter');
    await expect(page).toHaveURL(/\/ar\/login\?next=/);
    const selectedPath = new URL(page.url()).searchParams.get('next')!;
    expect(selectedPath).toBe(`/ar/courses/docker-mastery?lesson=${targetLesson.id}`);

    for (const locale of locales) {
      await owner.goto(`/${locale}/courses/docker-mastery`);
      await owner.getByRole('link', { name: targetLesson.titles[locale], exact: true }).click();
      await expect(owner).toHaveURL(`/${locale}/builder?id=${draft.id}&lesson=${targetLesson.id}&view=preview`);
      const preview = owner.locator('#draft-preview');
      await expect(preview.getByRole('heading', { name: targetLesson.titles[locale], exact: true })).toBeVisible();
      await expect(preview.locator('pre[dir="ltr"]').first()).toContainText('printf');
    }

    const learner = await createTestLearner();
    expect((await page.request.post('/api/auth/sign-in/email', {
      headers: { Origin: origin }, data: { email: learner.email, password: learner.password },
    })).status()).toBe(200);

    for (const locale of locales) {
      const route = `/${locale}/courses/docker-mastery`;
      const text = learningCopy(locale);
      const other = locale === 'ar' ? 'en' : 'ar';
      await page.goto(`/${locale}/courses`);
      await expect(page.locator('main a[href*="docker-mastery"]')).toHaveCount(1);
      await page.locator(`main a[href="${route}"]`).click();
      const outline = page.getByRole('region', { name: text.syllabus });
      await expect(outline.locator('.course-syllabus-modules details')).toHaveCount(7);
      await expect(outline.locator('.course-syllabus-modules li')).toHaveCount(19);
      await expect(outline.locator('details').filter({ has: page.locator('summary', { hasText: text.labWorkspace }) }).getByRole('listitem', { includeHidden: true })).toHaveCount(24);
      await expect(outline.locator('details').filter({ has: page.locator('summary', { hasText: text.quizzes }) }).getByRole('listitem', { includeHidden: true })).toHaveCount(19);
      const guest = await request.get(route);
      const html = await guest.text();
      expect(html).not.toContain('course fixture');
      expect(html).not.toContain('Which command prints text?');
      await page.locator(`.course-landing-languages a[hreflang="${other}"]`).click();
      await expect(page).toHaveURL(`/${other}/courses/docker-mastery`);

      for (const theme of themeCases) {
        await applyTheme(page, theme);
        await page.goto(route);
        await expect(page.locator('html')).toHaveCSS('color-scheme', theme.colorScheme);
        await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
        const disclosure = outline.locator('details').nth(1);
        await disclosure.locator('summary').press('Enter');
        await expect(disclosure).toHaveAttribute('open', '');
        await expect(disclosure.locator('li').first()).toBeVisible();
        for (const viewport of viewports) {
          await page.setViewportSize(viewport);
          expect(await page.evaluate(async () => {
            await document.fonts.ready;
            return document.documentElement.scrollWidth;
          }), route).toBeLessThanOrEqual(viewport.width);
        }
      }

      if (locale === 'ar') {
        await page.getByRole('link', { name: targetLesson.titles.ar, exact: true }).click();
        await expect(page).toHaveURL(selectedPath);
        await expect(page.getByText(text.selectedLesson, { exact: false })).toContainText(targetLesson.titles.ar!);
        await page.getByRole('button', { name: text.enroll, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`&lesson=${targetLesson.id}$`));
      }
      else await page.getByRole('link', { name: text.continueCourse, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/learning\\?id=`));
      await expect(page.locator('#current-lesson').getByRole('heading', {
        name: (locale === 'ar' ? targetLesson : course.modules[0].lessons[0]).titles[locale], exact: true,
      })).toBeVisible();
      await expect(page.locator('#current-lesson pre[dir="ltr"]').first()).toContainText('printf');
      if (locale === 'en') {
        await page.goto(route);
        await page.getByRole('link', { name: targetLesson.titles.en, exact: true }).click();
        await expect(page.locator('#current-lesson h2')).toHaveText(targetLesson.titles.en!);
      }
    }
  } finally {
    await Promise.all([owner.close(), database.end(), rm(fixture, { recursive: true, force: true })]);
  }
});
