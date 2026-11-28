export const portPublishingScenario = 'docker-port-publishing@1';
export const portPublishingBlock = '```azaly-simulation\n' + portPublishingScenario + '\n```';

export function simulationBlock(text: string) {
  const match = /^```azaly-simulation[ \t]*\r?\n([^\r\n]*)\r?\n```$/.exec(text.trim());
  if (!match) return null;
  return match[1].trim() === portPublishingScenario ? portPublishingScenario : 'unsupported';
}
