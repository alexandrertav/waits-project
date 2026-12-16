import type { BenchSensor, CalibrationReference, Sensor } from './references';

export type Screen = {
  sensor: Sensor;
  selected: string;
  temperature: string;
  prepared: boolean;
} & ScreenStep;

const screenCues = {
  scan: ['scan'], select: ['select', 'start'], prepare: ['prepare', 'continue', 'temperature'],
  observe: ['observe', 'review'], confirm: ['confirm', 'execute'], result: ['result'],
} as const;
type Phase = keyof typeof screenCues;
export type ScreenStep = { phase: 'scan'; cue?: undefined } | {
  [P in Phase]: { phase: P; cue: typeof screenCues[P][number] }
}[Phase];

export function isScreenStep(step: { phase: unknown; cue?: unknown }): step is ScreenStep {
  if (step.phase === 'scan' && step.cue === undefined) return true;
  return Object.entries(screenCues).some(([phase, cues]) =>
    phase === step.phase && cues.some(cue => cue === step.cue));
}

type PhysicalPoint = { sensor: BenchSensor; selected: string };
type LiquidRun = PhysicalPoint & { liquid: true; reference: Extract<CalibrationReference, { liquid: true }> };
type DryOrAirRun = PhysicalPoint & { liquid: false; reference: Extract<CalibrationReference, { liquid: false }> };
type Run = LiquidRun | DryOrAirRun;
export type ResultExit = 'done' | 'next';
type Mistake = { value: string; attempt: number };

export type Practice = { screen: Screen } & (
  | { stage: 'ready' | 'pickup' | 'done'; run: null; exit: ''; mistake: null }
  | { stage: 'phone'; run: Run | null; exit: ''; mistake: null }
  | { stage: 'bottle'; run: LiquidRun; exit: ''; mistake: Mistake | null }
  | { stage: 'sensor'; run: Run; exit: ''; mistake: Mistake | null }
  | { stage: 'attach'; run: Run; exit: ''; mistake: null }
  | { stage: 'return' | 'putback'; run: LiquidRun; exit: ResultExit | ''; mistake: null }
  | { stage: 'released'; run: DryOrAirRun | null; exit: ResultExit | ''; mistake: null }
);

export function practiceSensor({ run, screen }: Practice) {
  return run?.sensor ?? screen.sensor;
}

export type BenchPick = { kind: 'sensor'; value: Sensor } | { kind: 'bottle' | 'slot'; value: string };
export type Arrival = Extract<Practice['stage'], 'pickup' | 'attach' | 'putback'>;
export function isArrival(stage: Practice['stage']): stage is Arrival {
  return stage === 'pickup' || stage === 'attach' || stage === 'putback';
}

type PracticeEvent =
  | { type: 'start' | 'lifted' | 'attached' | 'returned' | 'resume' }
  | { type: 'screen'; screen: Screen; reference: CalibrationReference }
  | ({ type: 'pick' } & BenchPick)
  | { type: 'result'; exit: ResultExit };

export const initialScreen: Screen = { phase: 'scan', sensor: 'pH', selected: '', temperature: '', prepared: false };
export const initialPractice = { stage: 'ready', screen: initialScreen, run: null, exit: '', mistake: null } satisfies Practice;

export function advance(state: Practice, event: PracticeEvent): Practice {
  switch (event.type) {
    case 'start':
      return { ...initialPractice, stage: 'pickup' };
    case 'lifted':
      return state.stage === 'pickup' ? { ...state, stage: 'phone' } : state;
    case 'screen': {
      const screen = event.screen;
      if (state.stage !== 'phone') return { ...state, screen };
      if (state.run && ['select', 'scan', 'prepare'].includes(screen.phase) && !screen.prepared) {
        return state.run.liquid
          ? { ...state, screen, stage: 'return', run: state.run }
          : { ...state, screen, run: null };
      }
      if (!state.run && screen.phase === 'observe' && screen.selected && screen.sensor !== 'RTD' && !event.reference.clear && !screen.prepared) {
        const point = { sensor: screen.sensor, selected: screen.selected };
        const { reference } = event;
        return reference.liquid
          ? { ...state, screen, stage: 'bottle', run: { ...point, reference, liquid: true } }
          : { ...state, screen, stage: 'sensor', run: { ...point, reference, liquid: false } };
      }
      return { ...state, screen };
    }
    case 'pick':
      if ((state.stage === 'bottle' || state.stage === 'sensor') && event.kind === state.stage) {
        const expected = state.stage === 'bottle' ? state.run.reference.active.label : state.run.sensor;
        if (event.value !== expected) return { ...state, mistake: { value: event.value, attempt: (state.mistake?.attempt || 0) + 1 } };
        return { ...state, stage: state.stage === 'bottle' ? 'sensor' : 'attach', mistake: null };
      }
      if (state.stage === 'return' && event.kind === 'slot' && event.value === state.run.reference.active.label) return { ...state, stage: 'putback' };
      return state;
    case 'attached':
      return state.stage === 'attach' ? { ...state, stage: 'phone' } : state;
    case 'result':
      if (state.stage !== 'phone') return state;
      return state.run?.liquid
        ? { ...state, stage: 'return', run: state.run, exit: event.exit }
        : { ...state, stage: 'released', run: state.run, exit: event.exit };
    case 'returned':
      return state.stage === 'putback' ? { ...state, stage: 'released', run: null } : state;
    case 'resume':
      return state.stage === 'released' ? { ...state, stage: state.exit === 'done' ? 'done' : 'phone', exit: '', run: null } : state;
    default: return state;
  }
}
