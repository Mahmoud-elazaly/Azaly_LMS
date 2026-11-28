import type { ReactNode } from 'react';
import { learningCopy } from '@/features/learning/copy';
import type { PlayerBlock } from '@/features/learning/service';
import type { Locale } from '@/i18n/locales';
import { simulationBlock } from '@/features/simulation/lesson-block';
import { simulationCopy } from '@/features/simulation/copy';
import { PortPublishing } from './port-publishing';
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

export function LessonContent({ blocks, locale, practiceScope }: {
  blocks: PlayerBlock[]; locale: Locale; practiceScope?: string;
}) {
  return blocks.map((block) => <LessonBlock key={block.id} block={block} locale={locale}
    practiceScope={practiceScope && `${practiceScope}:${block.id}`} />);
}

function LessonBlock({ block, locale, practiceScope }: { block: PlayerBlock; locale: Locale; practiceScope?: string }) {
  const scenario = block.type === 'markdown' ? simulationBlock(block.text) : null;
  if (scenario === 'unsupported') return <p className="notice">{simulationCopy(locale).unsupported}</p>;
  if (scenario) return <PortPublishing locale={locale} practiceScope={practiceScope} />;
  if (Object.hasOwn(renderers, block.type)) return renderers[block.type](block, locale);
  return <p className="notice">{learningCopy(locale).unsupportedBlock}</p>;
}
