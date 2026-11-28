import type { ReactNode } from 'react';
import { learningCopy } from '@/features/learning/copy';
import type { PlayerBlock } from '@/features/learning/service';
import type { Locale } from '@/i18n/locales';
import { LessonMarkdown } from './lesson-markdown';

type BlockRenderer = (block: PlayerBlock, locale: Locale) => ReactNode;

const renderers: Record<PlayerBlock['type'], BlockRenderer> = {
  heading: (block) => <h3>{block.text}</h3>,
  paragraph: (block) => <p>{block.text}</p>,
  callout: (block) => <aside className="notice">{block.text}</aside>,
  code: (block, locale) => <pre dir="ltr" translate="no" tabIndex={0} role="group"
    aria-label={learningCopy(locale).codeExample}><code>{block.text}</code></pre>,
  markdown: (block, locale) => <LessonMarkdown source={block.text} locale={locale} codeLabel={learningCopy(locale).codeExample} />,
};

export function LessonContent({ blocks, locale }: { blocks: PlayerBlock[]; locale: Locale }) {
  return blocks.map((block) => <LessonBlock key={block.id} block={block} locale={locale} />);
}

function LessonBlock({ block, locale }: { block: PlayerBlock; locale: Locale }) {
  if (Object.hasOwn(renderers, block.type)) return renderers[block.type](block, locale);
  return <p className="notice">{learningCopy(locale).unsupportedBlock}</p>;
}
