import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { builderCopy } from '../../src/features/authoring/copy';
import type { CourseDocument } from '../../src/features/authoring/policy';
import { learningCopy } from '../../src/features/learning/copy';
import { simulationCopy } from '../../src/features/simulation/copy';
import { hostAddress } from '../../src/features/simulation/port-publishing';
import { portPublishingBlock } from '../../src/features/simulation/lesson-block';
import { applyTheme, themeCases } from './theme-cases';
import { createTestLearner } from './test-accounts';

const origin = 'http://127.0.0.1:3100';
const viewports = [{ width: 390, height: 844 }, { width: 1280, height: 800 }, { width: 1440, height: 900 }];
const locales = ['en', 'ar'] as const;

function post(request: APIRequestContext, path: string, data: object) {
  return request.post(path, { headers: { Origin: origin }, data });
}

async function signIn(page: Page, email: string, password: string) {
  expect((await post(page.request, '/api/auth/sign-in/email', { email, password })).status()).toBe(200);
}

function fixture() {
  const lessonId = randomUUID();
  const titles = { en: 'Send a request through a published port', ar: 'ابعت Request عن طريق Port منشور' };
  const document: CourseDocument = {
    slug: 'p0-docker-port-practice', position: 0,
    translations: {
      en: { title: 'Docker port practice', summary: 'Follow an HTTP request from the host to the container.' },
      ar: { title: 'تدريب على نشر الـ Ports في Docker', summary: 'تابع الـ Request من الـ Host لحد الـ Container.' },
    },
    modules: [{ id: randomUUID(), titles: { en: 'Container networking', ar: 'شبكات الـ Containers' }, lessons: [
      {
        id: randomUUID(), titles: { en: 'An unsupported activity', ar: 'نشاط مش مدعوم' },
        blocks: [{ id: randomUUID(), type: 'markdown', translations: {
          en: portPublishingBlock.replace('@1', '@2'), ar: portPublishingBlock.replace('@1', '@2'),
        } }],
      },
      {
        id: lessonId, titles, blocks: [{ id: randomUUID(), type: 'paragraph', translations: {
          en: 'The HTTP service listens on container port 80.',
          ar: 'خدمة HTTP بتسمع على الـ Port 80 جوّه الـ Container.',
        } }],
      },
    ] }],
  };
  return { document, lessonId, titles };
}

async function feedbackContrast(feedback: Locator) {
  return feedback.evaluate((element) => {
    const { color, backgroundColor } = getComputedStyle(element);
    function luminance(rgb: string) {
      const channels = rgb.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map((value) => Number(value) / 255);
      if (!channels) throw new Error('Expected an opaque sRGB color for simulation feedback');
      const [r, g, b] = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    const colors = [luminance(color), luminance(backgroundColor)];
    return (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05);
  });
}

test.skip(process.env.PHASE12_TEST !== '1', 'Uses the cumulative gate and its isolated accounts');

test('publishes and restores a bilingual practice block without granting course credit', async ({ browser, page, request }) => {
  test.setTimeout(150_000);
  const password = process.env.AUTH_TEST_OWNER_PASSWORD;
  if (!password) throw new Error('Missing isolated Owner credentials');
  const { document: draftDocument, lessonId, titles } = fixture();
  const owner = await browser.newPage();
  try {
    await signIn(owner, 'owner@example.test', password);
    const created = await post(owner.request, '/api/authoring', { operation: 'create', slug: draftDocument.slug });
    expect(created.status()).toBe(200);
    const { id } = await created.json();
    expect((await post(owner.request, '/api/authoring', { operation: 'save', id, version: 1, document: draftDocument })).status()).toBe(200);
    expect((await request.get(`/en/courses/${draftDocument.slug}`)).status()).toBe(404);

    await owner.goto(`/en/builder?id=${id}`);
    const builder = builderCopy('en');
    await owner.getByRole('button', { name: builder.preview, exact: true }).click();
    await expect(owner.getByText(simulationCopy('en').unsupported, { exact: true })).toBeVisible();
    await owner.getByRole('button', { name: titles.en, exact: true }).click();
    await owner.getByRole('button', { name: simulationCopy('en').add, exact: true }).click();
    await expect(owner.getByRole('region', { name: simulationCopy('en').heading })).toBeVisible();
    await owner.getByRole('button', { name: builder.save, exact: true }).click();
    await expect(owner.getByText(builder.saved, { exact: true })).toBeVisible();
    await owner.getByRole('link', { name: 'العربية', exact: true }).click();
    await expect(owner).toHaveURL(`/ar/builder?id=${id}&lesson=${lessonId}`);
    await expect(owner.getByLabel(builderCopy('ar').lessonTitle)).toHaveValue(titles.ar);
    await expect(owner.getByLabel(builderCopy('ar').blockText).last()).toHaveAttribute('dir', 'ltr');
    await owner.getByRole('button', { name: builderCopy('ar').preview, exact: true }).click();
    await expect(owner.getByRole('region', { name: simulationCopy('ar').heading })).toBeVisible();
    await owner.getByRole('button', { name: builderCopy('ar').publish, exact: true }).click();
    await expect(owner.getByText(builderCopy('ar').coursePublished, { exact: true })).toBeVisible();

    const student = await createTestLearner('Practice learner');
    await signIn(page, student.email, student.password);
    const enrolled = await post(page.request, '/api/learning', { operation: 'enroll', slug: draftDocument.slug, locale: 'en' });
    expect(enrolled.status()).toBe(200);
    const { id: enrollment } = await enrolled.json();
    await page.goto(`/en/learning?id=${enrollment}&lesson=${lessonId}`);
    const text = simulationCopy('en');
    const widget = page.getByRole('region', { name: text.heading });
    const unexpectedRequests: string[] = [];
    page.on('request', (outgoing) => {
      if (outgoing.method() !== 'GET' || new URL(outgoing.url()).host === hostAddress) unexpectedRequests.push(outgoing.url());
    });
    await widget.getByLabel(text.mapping).selectOption('81');
    await widget.getByRole('button', { name: text.start }).press('Enter');
    await widget.getByRole('button', { name: text.request }).press('Enter');
    await expect(widget.getByRole('button', { name: text.request })).toBeFocused();
    await expect(widget.getByRole('status')).toContainText(text.wrongPort);
    await widget.getByRole('button', { name: text.stop }).click();
    await widget.getByLabel(text.mapping).selectOption('80');
    await widget.getByRole('button', { name: text.start }).click();
    await widget.getByRole('button', { name: text.request }).click();
    await expect(widget.getByRole('status')).toContainText('HTTP 200');
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '0');
    expect(unexpectedRequests).toEqual([]);

    await page.getByRole('button', { name: learningCopy('en').complete }).click();
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '50');
    await page.getByRole('link', { name: 'العربية', exact: true }).click();
    await expect(page).toHaveURL(`/ar/learning?id=${enrollment}&lesson=${lessonId}`);
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '50');
    const arabic = simulationCopy('ar');
    const localized = page.getByRole('region', { name: arabic.heading });
    await expect(localized.getByRole('status')).toContainText(arabic.reachable);
    await expect(localized.getByText('-p 127.0.0.1:8080:80')).toHaveAttribute('dir', 'ltr');
    await localized.getByRole('button', { name: arabic.reset }).click();
    await expect(localized.getByRole('status')).toContainText(arabic.idle);

    for (const locale of locales) {
      for (const theme of themeCases) {
        await Promise.all([applyTheme(page, theme), applyTheme(owner, theme)]);
        await Promise.all([
          page.goto(`/${locale}/learning?id=${enrollment}&lesson=${lessonId}`),
          owner.goto(`/${locale}/builder?id=${id}&lesson=${lessonId}`),
        ]);
        await owner.getByRole('button', { name: builderCopy(locale).preview, exact: true }).click();
        const feedback = page.getByRole('region', { name: simulationCopy(locale).heading }).getByRole('status');
        expect(await feedbackContrast(feedback)).toBeGreaterThanOrEqual(4.5);
        for (const viewport of viewports) {
          for (const current of [page, owner]) {
            await current.setViewportSize(viewport);
            await expect(current.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
            await expect(current.locator('html')).toHaveCSS('color-scheme', theme.colorScheme);
            await expect(current.getByRole('region', { name: simulationCopy(locale).heading })).toBeVisible();
            expect(await current.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
          }
        }
      }
    }

    await page.goto('/en/workbench');
    await expect(page.getByRole('heading', { name: simulationCopy('en').workbench })).toBeVisible();
    await expect(page.getByRole('region', { name: text.heading }).getByRole('status')).toContainText(text.idle);
  } finally {
    await owner.close();
  }
});
