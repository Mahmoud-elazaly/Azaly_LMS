'use client';

import { useId, useState, useSyncExternalStore } from 'react';
import {
  containerPorts, hostAddress, requestOutcome, servicePort, transitionPortPublishing, validatePracticeState,
  type PortPublishingState,
} from '@/features/simulation/port-publishing';
import { simulationCopy } from '@/features/simulation/copy';
import type { Locale } from '@/i18n/locales';

function readSnapshot(key: string | undefined) {
  try {
    return key ? sessionStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function saveSnapshot(key: string | undefined, state: PortPublishingState) {
  if (!key) return;
  try {
    sessionStorage.setItem(key, JSON.stringify(state));
  } catch {
    // The current widget can continue with its in-memory state.
  }
}

const subscribeToSnapshot = () => () => {};

export function PortPublishing({ locale, practiceScope, heading: Heading = 'h3' }: {
  locale: Locale; practiceScope?: string; heading?: 'h2' | 'h3';
}) {
  const text = simulationCopy(locale);
  const title = useId();
  const key = practiceScope && `azaly:port-publishing:v1:${practiceScope}`;
  const saved = useSyncExternalStore(subscribeToSnapshot, () => readSnapshot(key), () => null);
  const [practice, setPractice] = useState<PortPublishingState>();
  const state = practice ?? validatePracticeState(saved);
  const outcome = requestOutcome(state);
  const publishFlag = state.mapping === 'none' ? undefined : `-p ${hostAddress}:${state.mapping}`;

  function dispatch(input: unknown) {
    const next = transitionPortPublishing(state, input);
    setPractice(next);
    saveSnapshot(key, next);
  }

  return <section className="notice simulation" aria-labelledby={title}>
    <header>
      <p className="simulation-label">{text.practice}</p>
      <Heading id={title}>{text.heading}</Heading>
      <p>{text.intro}</p>
      <p>{text.assumption} <code dir="ltr" translate="no">{servicePort}</code>.</p>
    </header>
    <dl className="simulation-route">
      <div><dt>{text.host}</dt><dd><code dir="ltr" translate="no">{hostAddress}</code></dd></div>
      <div><dt>{text.published}</dt><dd>{publishFlag
        ? <code dir="ltr" translate="no">{publishFlag}</code> : text.none}</dd></div>
      <div><dt>{text.service}</dt><dd><code dir="ltr" translate="no">{servicePort}/tcp</code>
        <span>{state.running ? text.running : text.offline}</span></dd></div>
    </dl>
    <label className="simulation-mapping">{text.mapping}
      <select name="simulation-port" dir="ltr" value={state.mapping} disabled={state.running}
        onChange={(event) => dispatch({ type: 'configure', mapping: event.target.value })}>
        <option value="none" dir={locale === 'ar' ? 'rtl' : 'ltr'}>{text.none}</option>
        {containerPorts.map((port) => <option key={port}>{port}</option>)}
      </select>
    </label>
    <div className="builder-controls">
      <button type="button" className="identity-button" onClick={() => dispatch({ type: state.running ? 'stop' : 'start' })}>
        {state.running ? text.stop : text.start}
      </button>
      <button type="button" className="identity-button primary-action" onClick={() => dispatch({ type: 'request' })}>{text.request}</button>
      <button type="button" className="identity-button" onClick={() => dispatch({ type: 'reset' })}>{text.reset}</button>
    </div>
    <div className="simulation-feedback" role="status">
      {outcome !== 'idle' && <p>{text.response} <strong>{outcome === 'reachable'
        ? <code dir="ltr" translate="no">HTTP 200</code> : text.noResponse}</strong></p>}
      <p>{text[outcome]}</p>
    </div>
    <a className="simulation-source" href="https://docs.docker.com/engine/network/port-publishing/">{text.source}</a>
  </section>;
}
