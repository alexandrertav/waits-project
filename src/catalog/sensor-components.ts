// Left to right with the case handle facing the viewer. These are physical sockets.
export const photographedCircuits = [
  { id: 'ezo-rtd', label: 'RTD', color: '#282c2c', colorName: 'dark gray', socket: 'the leftmost socket' },
  { id: 'ezo-do', label: 'DO', color: '#e6a615', colorName: 'yellow', socket: 'the socket second from the left' },
  { id: 'ezo-ec', label: 'EC', color: '#2c8473', colorName: 'green', socket: 'the socket second from the right' },
  { id: 'ezo-ph', label: 'pH', color: '#b62d3c', colorName: 'red', socket: 'the rightmost socket' },
] as const;

export const photographedCircuitPlacement = 'Photographed in the assembly';
export const circuitPlacementCaption = 'Illustrative top view of the photographed circuit sockets, with the handle nearest you.';
export const pendingProbePlacement = 'Exact placement unverified';
export const circuitPlacementSource = ['WAITS interior photo references', '../../about/#interior'] as const;

export function circuitEvidence(id: typeof photographedCircuits[number]['id']) {
  const circuit = photographedCircuits.find(circuit => circuit.id === id);
  if (!circuit) throw new Error(`Unknown photographed circuit: ${id}`);
  const { colorName, socket } = circuit;
  return `With the handle facing you, the ${colorName} board sits in ${socket} on the Tentacle Shield. Its identity and relative position follow the WAITS interior photos and Atlas Scientific circuit illustrations. UART channel assignment and cable route need a bench check.`;
}

const additionalPairs = [
  {
    id: 'ec',
    label: 'EC',
    quantity: 'Electrical conductivity (µS/cm)',
    circuitPage: 'ezo-conductivity-circuit',
    circuitSummary: 'Converts the EC probe’s electrode response into a digital conductivity reading.',
    circuitPurpose: 'The circuit uses the EC probe’s electrode response to determine how readily the water conducts electricity. Dissolved ions contribute to that conductivity.',
    probePage: 'conductivity-probe-k-1-0',
    probeExample: 'ENV-40-EC-K1.0',
    probeSummary: 'Exposes electrodes to the water so the EZO circuit can measure conductivity.',
    probePurpose: 'The physical probe places electrodes in the sample. The EC EZO circuit uses their electrical response and the probe’s cell constant to determine conductivity.',
    signal: 'Electrode response',
    probeCheck: 'The installed probe’s SKU, cell constant and matching underside fitting need a physical check.',
  },
  {
    id: 'do',
    label: 'DO',
    quantity: 'Dissolved oxygen concentration (mg/L)',
    circuitPage: 'ezo-dissolved-oxygen-circuit',
    circuitSummary: 'Converts the DO probe’s signal into a digital dissolved oxygen reading.',
    circuitPurpose: 'The circuit turns the electrical signal from a compatible probe into a reading of how much oxygen is dissolved in the water.',
    probePage: 'dissolved-oxygen-probe',
    probeExample: 'ENV-40-DOX',
    probeSummary: 'Senses dissolved oxygen in the water and supplies a signal to the DO circuit.',
    probePurpose: 'In the example galvanic probe, dissolved oxygen passes through a membrane and produces an electrical signal. The DO EZO circuit uses that signal to calculate the concentration.',
    signal: 'Electrical signal',
    probeCheck: 'The installed probe’s SKU and matching underside fitting need a physical check.',
  },
  {
    id: 'rtd',
    label: 'RTD',
    quantity: 'Water temperature (°C)',
    circuitPage: 'ezo-rtd-temperature-circuit',
    circuitSummary: 'Converts the RTD probe’s resistance into a digital temperature reading.',
    circuitPurpose: 'The circuit measures the resistance of a compatible resistance temperature detector (RTD) and converts it to temperature using the sensor’s resistance–temperature relationship.',
    probePage: 'standard-temp-probe',
    probeExample: 'PT-ST',
    probeSummary: 'Changes electrical resistance with water temperature.',
    probePurpose: 'The sensing element in a resistance temperature detector (RTD) changes resistance as its temperature changes. The RTD EZO circuit measures that resistance to determine the water temperature.',
    signal: 'Temperature-dependent resistance',
    probeCheck: 'The installed probe’s SKU, RTD type and matching underside fitting need a physical check.',
  },
] as const;

export const sensorComponents = additionalPairs.flatMap(pair => {
  const circuitId = `ezo-${pair.id}` as const;
  const probeId = `probe-${pair.id}` as const;
  const circuitName = `${pair.label} EZO circuit`;
  const probeName = `${pair.label} probe`;
  return [
    {
      id: circuitId,
      name: circuitName,
      category: 'circuits',
      model: `Atlas Scientific EZO-${pair.label}`,
      quantity: pair.quantity,
      summary: pair.circuitSummary,
      purpose: pair.circuitPurpose,
      placement: photographedCircuitPlacement,
      evidence: circuitEvidence(circuitId),
      evidenceSource: circuitPlacementSource,
      assembly: true,
      interior: true,
      source: [`Atlas Scientific ${pair.label} circuit documentation`, `https://atlas-scientific.com/embedded-solutions/${pair.circuitPage}/`],
      visual: { caption: circuitPlacementCaption },
      related: probeId,
    },
    {
      id: probeId,
      name: probeName,
      category: 'probes',
      quantity: pair.quantity,
      summary: pair.probeSummary,
      purpose: pair.probePurpose,
      placement: pendingProbePlacement,
      evidence: `Atlas Scientific ${pair.probeExample} illustrates this probe type. ${pair.probeCheck}`,
      exampleModel: pair.probeExample,
      source: [`Atlas Scientific example ${pair.label} probe documentation`, `https://atlas-scientific.com/probes/${pair.probePage}/`],
      visual: {
        steps: ['Water sample', probeName, pair.signal, circuitName],
        caption: 'Illustrative signal flow from the water sample to the circuit.',
      },
      related: circuitId,
    },
  ] as const;
});

export const orpCircuit = {
  id: 'ezo-orp',
  name: 'ORP EZO circuit',
  category: 'circuits',
  model: 'Atlas Scientific EZO-ORP',
  quantity: 'Oxidation–reduction potential (mV)',
  summary: 'Supported circuit example for measuring oxidation–reduction potential.',
  purpose: 'The circuit reads the voltage of an ORP probe relative to its reference electrode. The reading reflects the sample’s tendency to oxidize or reduce substances.',
  placement: 'Supported example · installation unverified',
  evidence: 'The WAITS sender firmware recognizes EZO ORP. The photographed Tentacle Shield shows the pH, EC, DO and RTD circuits.',
  evidenceSource: ['WAITS sender firmware references', '../../about/#control'],
  source: ['Atlas Scientific ORP circuit documentation', 'https://atlas-scientific.com/embedded-solutions/ezo-orp-circuit/'],
  visual: {
    steps: ['Water sample', 'ORP probe', 'ORP EZO circuit'],
    caption: 'Illustrative signal flow for a supported ORP measurement.',
  },
} as const;
