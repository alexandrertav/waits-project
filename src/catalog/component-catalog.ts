import { assemblyParts, controlTopics } from './assembly-parts.ts';
import {
  circuitEvidence, circuitPlacementSource, orpCircuit, pendingProbePlacement, photographedCircuitPlacement, photographedCircuits, sensorComponents,
} from './sensor-components.ts';
import { undersideProbes } from './underside-probes.ts';

export const categories = {
  enclosure: 'Enclosure and mounting',
  power: 'Power',
  control: 'Control and radio',
  circuits: 'Sensor circuits',
  probes: 'Probes',
};

export const phCircuit = {
  id: 'ezo-ph',
  name: 'pH EZO circuit',
  category: 'circuits',
  model: 'Atlas Scientific EZO-pH',
  quantity: 'pH (acidity or alkalinity)',
  summary: 'Converts the voltage from the pH probe into a digital pH reading.',
  purpose: 'Inside the enclosure, the circuit converts the small voltage from the physical pH probe into a digital reading. The reading indicates how acidic or alkaline the water is. The WAITS firmware selects a UART multiplexer channel and requests the reading for the ESP32 sender.',
  placement: photographedCircuitPlacement,
  evidence: circuitEvidence('ezo-ph'),
  evidenceSource: circuitPlacementSource,
  assembly: true,
  interior: true,
  source: ['Atlas Scientific circuit documentation', 'https://atlas-scientific.com/embedded-solutions/ezo-ph-circuit/'],
  visual: {
    src: '/assets/ezo-ph-bench.jpg',
    alt: 'Red pH EZO circuit beside the green circuit on the Tentacle Shield above the probe connectors',
    caption: 'WAITS bench photo. The red module beside the shield’s white section is the pH EZO circuit.',
  },
  related: 'probe-ph',
} as const;

export const components = [
  phCircuit,
  {
    id: 'probe-ph',
    name: 'pH probe',
    category: 'probes',
    quantity: 'pH (acidity or alkalinity)',
    summary: 'Contacts the water and produces the voltage that the pH circuit reads.',
    purpose: 'The physical probe sits in the water. Its sensing tip produces a small voltage that varies with the sample’s pH. That signal travels to the pH EZO circuit inside the enclosure, where it becomes a digital reading.',
    placement: pendingProbePlacement,
    evidence: 'WAITS photos show several fittings underneath the enclosure. The exact pH probe model and which fitting carries its cable still need a physical check. Atlas Scientific ENV-40-pH is a documented example of this type of probe.',
    exampleModel: 'ENV-40-pH',
    source: ['Atlas Scientific example pH probe documentation', 'https://atlas-scientific.com/probes/ph-probe/'],
    visual: {
      steps: ['Water sample', 'pH probe', 'pH EZO circuit'],
      caption: 'Signal flow. The probe contacts the water and sends a voltage to the circuit inside the enclosure.',
    },
    related: 'ezo-ph',
  },
  ...sensorComponents,
  orpCircuit,
  ...assemblyParts,
  ...controlTopics,
] as const;

export type ComponentId = typeof components[number]['id'];
export type PartId = ComponentId | typeof undersideProbes[number]['id'];

export function documentedComponent<Id extends ComponentId>(id: Id) {
  const component = components.find((item): item is typeof item & { id: Id } => item.id === id);
  if (!component) throw new Error(`Unknown component: ${id}`);
  return component;
}

export type Category = keyof typeof categories;
type SourceLink = readonly [label: string, href: string];

export type InstalledPartId = Extract<typeof components[number] | typeof undersideProbes[number], { assembly: true }>['id'];
export type InstalledPart = PartDescription & { id: InstalledPartId; assembly: true };
export type Part = InstalledPart | (PartDescription & { id: Exclude<PartId, InstalledPartId>; assembly?: false });

interface PartDescription {
  name: string;
  category: Category;
  summary: string;
  purpose: string;
  evidence: string;
  placement?: string;
  quantity?: string;
  model?: string;
  exampleModel?: string;
  interior?: boolean;
  view?: 'shell' | 'rear' | 'outer-lid' | 'underside';
  source?: SourceLink;
  evidenceSource?: SourceLink;
  related?: PartId;
  visual?: { src?: string; alt?: string; steps?: readonly string[]; label?: string; caption: string };
}

const parts: readonly Part[] = [...components, ...undersideProbes];
export const catalog = new Map(parts.map(part => [part.id, part]));
export const benchIds = [
  'solar-panel', 'enclosure-base', 'battery', 'charge-controller', 'tentacle-shield',
  'esp32-sender', ...photographedCircuits.map(circuit => circuit.id),
  // Restore the underside probes to the workbench after their models are revised.
] satisfies InstalledPartId[];
export const assemblyIds = parts.filter(part => part.assembly === true).map(part => part.id);
export const enclosureShellIds: InstalledPartId[] = ['enclosure-base', 'enclosure-lid'];
export const exploreIds = assemblyIds.filter(id => !enclosureShellIds.includes(id));

export function componentPath(component: Pick<Part, 'id'>): `components/${PartId}/` {
  return `components/${component.id}/`;
}
