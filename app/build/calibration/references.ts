import { photographedCircuits } from '../../../src/catalog/sensor-components.ts';

export type Sensor = typeof photographedCircuits[number]['label'];
export type BenchSensor = Exclude<Sensor, 'RTD'>;
type Bottle = { label: string; color: string };
export type CalibrationReference = { bottles: Bottle[]; clear: boolean; instruction: string } & (
  | { liquid: true; active: Bottle }
  | { liquid: false; active: Bottle | undefined }
);

const buffers = [
  { label: 'pH 4.00', color: '#c95f63' }, { label: 'pH 7.00', color: '#438a69' }, { label: 'pH 10.00', color: '#4388b4' },
];
const standards: Record<BenchSensor, Bottle[]> & { RTD?: never } = {
  pH: buffers,
  EC: [{ label: '1413 µS/cm', color: '#54869c' }, { label: '12880 µS/cm', color: '#7b78a5' }],
  DO: [{ label: '0 mg/L O₂', color: '#658ca0' }],
};

// Left-to-right order of the four fittings in the simulation.
export const probeOrder = photographedCircuits.map(circuit => circuit.label).reverse();

export function references(sensor: Sensor, selected: string, t: (en: string, pt: string) => string): CalibrationReference {
  const bottles = standards[sensor] ?? [];
  const active = bottles.find(item => item.label === selected || sensor === 'EC' && selected.includes(item.label.split(' ')[0]))
    || (sensor === 'pH' ? buffers[1] : bottles[0]);
  const dry = selected.includes('seco');
  const air = selected.includes('ar ambiente');
  const clear = selected.startsWith('Limpar');
  const instruction = dry
    ? t('Use the clean, completely dry conductivity sensor under the case.', 'Use o sensor de condutividade limpo e completamente seco sob a caixa.')
    : t('Keep the dissolved oxygen sensor under the case exposed to ambient air.', 'Mantenha o sensor de oxigênio dissolvido sob a caixa exposto ao ar ambiente.');
  const reference = { bottles, clear, instruction };
  return active && !dry && !air && !clear
    ? { ...reference, active, liquid: true }
    : { ...reference, active, liquid: false };
}
