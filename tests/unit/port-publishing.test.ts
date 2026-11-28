import { describe, expect, it } from 'vitest';
import { portPublishingBlock, simulationBlock } from '../../src/features/simulation/lesson-block';
import {
  initialPortPublishing, requestOutcome, transitionPortPublishing, validatePracticeState,
} from '../../src/features/simulation/port-publishing';

describe('Docker port publishing practice', () => {
  it.each([
    ['none', 'unpublished'],
    ['81', 'wrongPort'],
    ['80', 'reachable'],
  ])('routes a request with mapping %s to %s', (mapping, outcome) => {
    const configured = transitionPortPublishing(initialPortPublishing, { type: 'configure', mapping });
    const running = transitionPortPublishing(configured, { type: 'start' });
    const result = transitionPortPublishing(running, { type: 'request' });
    expect(requestOutcome(result)).toBe(outcome);
    expect(result).toEqual(transitionPortPublishing(running, { type: 'request' }));
    expect(requestOutcome(running)).toBe('idle');
  });

  it('freezes mappings while running and resets modeled state', () => {
    const configured = transitionPortPublishing(initialPortPublishing, { type: 'configure', mapping: '80' });
    const running = transitionPortPublishing(configured, { type: 'start' });
    expect(transitionPortPublishing(running, { type: 'configure', mapping: '81' })).toBe(running);
    const stopped = transitionPortPublishing(running, { type: 'stop' });
    const result = transitionPortPublishing(stopped, { type: 'request' });
    expect(requestOutcome(result)).toBe('stopped');
    expect(transitionPortPublishing(result, { type: 'reset' })).toEqual(initialPortPublishing);
  });

  it('rejects unsupported actions and invalid or incompatible saved state', () => {
    for (const input of ['docker run', { type: 'configure', mapping: '443' }, { type: 'start', command: 'anything' }]) {
      expect(transitionPortPublishing(initialPortPublishing, input)).toBe(initialPortPublishing);
    }
    const snapshot = { version: 1, mapping: '80', running: true, tested: true };
    expect(validatePracticeState(JSON.stringify(snapshot))).toEqual(snapshot);
    for (const invalid of ['{', JSON.stringify({ ...snapshot, version: 2 }),
      JSON.stringify({ ...snapshot, mapping: '443' }), JSON.stringify({ ...snapshot, extra: 'x'.repeat(200) })]) {
      expect(validatePracticeState(invalid)).toEqual(initialPortPublishing);
    }
  });

  it('recognizes only the allowlisted standalone simulation block', () => {
    expect(simulationBlock(portPublishingBlock.replaceAll('\n', '\r\n'))).toBe('docker-port-publishing@1');
    expect(simulationBlock(portPublishingBlock.replace('@1', '@2'))).toBe('unsupported');
    expect(simulationBlock(portPublishingBlock.replace('docker-port-publishing@1', '<script>ignored</script>'))).toBe('unsupported');
    expect(simulationBlock(`Intro\n\n${portPublishingBlock}`)).toBeNull();
  });
});
