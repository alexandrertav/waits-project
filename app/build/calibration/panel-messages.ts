import { probeOrder } from './references';
import { isScreenStep, type Screen, type ResultExit } from './practice';

export type GuideMessage =
  | { type: 'sync' }
  | { type: 'prepare-probe'; selected: string }
  | { type: 'release-result'; exit: ResultExit };

export type PanelMessage =
  | ({ type: 'sender-screen' } & Screen)
  | { type: 'sender-result-action'; exit: ResultExit };

export function panelMessage(data: unknown): PanelMessage | undefined {
  if (!data || typeof data !== 'object' || !('type' in data)) return;
  const { type } = data;
  if (type === 'sender-result-action' && 'exit' in data && (data.exit === 'done' || data.exit === 'next')) {
    return { type, exit: data.exit };
  }
  if (type !== 'sender-screen' || !('sensor' in data) || !('phase' in data)
    || !('selected' in data) || typeof data.selected !== 'string'
    || !('temperature' in data) || typeof data.temperature !== 'string'
    || !('prepared' in data) || typeof data.prepared !== 'boolean') return;
  const sensor = probeOrder.find(name => name === data.sensor);
  const step = { phase: data.phase, cue: 'cue' in data ? data.cue : undefined };
  if (sensor && isScreenStep(step)) return { type, ...step, sensor, selected: data.selected, temperature: data.temperature, prepared: data.prepared };
}
