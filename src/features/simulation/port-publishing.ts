import { z } from 'zod';

export const containerPorts = ['80', '81'] as const;
export const mappings = ['none', ...containerPorts] as const;
export const hostAddress = '127.0.0.1:8080';
export const servicePort = containerPorts[0];

const mapping = z.enum(mappings);
const action = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('configure'), mapping }),
  z.strictObject({ type: z.enum(['start', 'stop', 'request', 'reset']) }),
]);
type Action = z.infer<typeof action>;

const snapshot = z.strictObject({
  version: z.literal(1),
  mapping,
  running: z.boolean(),
  tested: z.boolean(),
});
export type PortPublishingState = z.infer<typeof snapshot>;

export const initialPortPublishing: PortPublishingState = {
  version: 1, mapping: 'none', running: false, tested: false,
};

export function validatePracticeState(serialized: string | null): PortPublishingState {
  if (!serialized || serialized.length > 128) return initialPortPublishing;
  try {
    const result = snapshot.safeParse(JSON.parse(serialized));
    return result.success ? result.data : initialPortPublishing;
  } catch {
    return initialPortPublishing;
  }
}

export function transitionPortPublishing(state: PortPublishingState, input: unknown): PortPublishingState {
  const result = action.safeParse(input);
  if (!result.success) return state;
  const command: Action = result.data;
  switch (command.type) {
    case 'configure': return state.running ? state : { ...state, mapping: command.mapping, tested: false };
    case 'start': return state.running ? state : { ...state, running: true, tested: false };
    case 'stop': return state.running ? { ...state, running: false, tested: false } : state;
    case 'request': return { ...state, tested: true };
    case 'reset': return initialPortPublishing;
  }
}

export function requestOutcome(state: PortPublishingState) {
  if (!state.tested) return 'idle';
  if (!state.running) return 'stopped';
  if (state.mapping === 'none') return 'unpublished';
  if (state.mapping !== servicePort) return 'wrongPort';
  return 'reachable';
}
