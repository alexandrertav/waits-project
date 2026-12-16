import { documentedComponent, type ComponentId } from '../catalog/component-catalog.ts';
import { photographedCircuits } from '../catalog/sensor-components.ts';

export const buildReference = {
  name: 'Photographed WAITS sender prototype',
  revision: 'Hardware revision pending',
};

// A null count means the quantity still needs a physical inventory.
function part<Id extends ComponentId, AccessoryId extends string = never>(
  id: Id, count: number | null, compatibility: string, evidence: string,
  accessory?: { id: AccessoryId; name: string },
) {
  const component = documentedComponent(id);
  return { ...(accessory ?? { id, name: component.name }), component, count, compatibility, evidence };
}

export const buildSensors = photographedCircuits.map(({ id, label }) => {
  const circuit = documentedComponent(id);
  return { id, label, probeId: circuit.related };
});

export const buildStages = [
  {
    id: 'enclosure',
    title: 'Prepare the enclosure',
    purpose: 'Identify where the enclosure supports the lid, protects the electronics and provides openings for cable and probe fittings.',
    prerequisites: 'Identify the case by its label and inspect the base, lid, gasket and hinge on an empty, unpowered enclosure.',
    tools: 'Calipers, a straightedge and removable labels for recording measurements.',
    procedure: 'With the handle facing you, locate the rear hinge, the lid cable entry, the side supports and the four visible underside fittings. Record their positions and compare them with the enclosure and lid you plan to use.',
    outcome: 'A sketch identifies the reference faces and distinguishes existing openings from positions that still need measurements.',
    evidence: 'Exterior photos show relative positions. Hole centers, gland and fitting sizes, support dimensions, seal details and fastener quantities still need measurements.',
    source: ['Exterior and mounting photos', 'exterior'],
    parts: [
      part('enclosure-base', 1, 'Match the base to the lid and gasket. Pelican/Peli 1450 is a candidate case identification.', 'Base photographed. Case model, dimensions and hole pattern pending.'),
      part('enclosure-lid', 1, 'Match the lid and seal to the enclosure base. Verify clearance for the attached panel and leads.', 'Lid photographed. Seal specification and clearance pending.'),
      part('rear-hinge', 1, 'Match the hinge assembly to the enclosure. Verify pivot location and opening clearance.', 'Rear hinge assembly photographed. Pin dimensions and opening stop pending.'),
      part('enclosure-base', null, 'Match the side supports to the base and its mounting pattern.', 'Supports photographed. Count, thickness and bore spacing pending.', { id: 'side-supports', name: 'Side supports' }),
      part('enclosure-lid', 1, 'Match the gland to the cable diameter and the lid opening.', 'One rear lid cable entry is visible. Thread, seal and cable range pending.', { id: 'lid-cable-gland', name: 'Lid cable gland' }),
    ],
  },
  {
    id: 'mounting',
    title: 'Mount the electronics',
    purpose: 'Plan where the shield and sender sit so the lid can move and the boards remain accessible.',
    prerequisites: 'Identify the board markings and measure the available space, including connector height and lid clearance.',
    tools: 'Calipers, a ruler and paper for a full-size layout.',
    procedure: 'Use the handle as the front reference. Sketch the Tentacle Shield on the left and the OLED sender in front of it. Use the outline of each actual part to check access to connectors and compare the layout against the free space under the closed lid.',
    outcome: 'A layout records the board positions, connector access and which mounting details still need a fit check.',
    evidence: 'The interior photo establishes relative board positions. Standoff sizes and quantities, mounting hole positions, wiring and physical clearance need verification.',
    source: ['Interior and bench photos', 'interior'],
    parts: [
      part('tentacle-shield', 1, 'The bench photo shows a Whitebox Labs T1.16 marking. Match the shield revision and circuit sockets to the physical board.', 'Carrier photographed. Confirm the revision on the unit and measure the mounting pattern.'),
      part('esp32-sender', 1, 'Match the printed board revision and connector layout before choosing mounts or an antenna feed.', 'OLED board photographed. Exact board revision and pinout pending.'),
      part('enclosure-base', null, 'Match the mounting plate, standoffs and fasteners to the board holes and usable enclosure depth.', 'Board supports are visible. Plate details, hardware count and sizes pending.', { id: 'board-mounting-hardware', name: 'Board mounting hardware' }),
    ],
  },
  {
    id: 'power',
    title: 'Plan the power assembly',
    purpose: 'Locate the panel and charging system and identify clearance needs for the lid-mounted hardware.',
    prerequisites: 'Record the panel, controller and battery labels and obtain the manuals for their exact models before selecting electrical parts.',
    tools: 'Calipers, a ruler and labels for recording names and positions on unpowered parts.',
    procedure: 'Sketch the panel and its mounts on the lid, the controller along the right wall and the battery near the rear center. Include the antenna at the rear of the lid so the clearance sketch accounts for its feed and the panel leads near the hinge.',
    outcome: 'A placement sketch and a list of ratings, terminal assignments and cable clearances to verify before wiring.',
    evidence: 'Photos establish approximate placement and show leads near the hinge. Exact electrical compatibility, wiring, polarity, cable sizes and hardware fit are pending review.',
    source: ['Interior photo references', 'interior'],
    parts: [
      part('solar-panel', 1, 'Match the panel ratings to the controller’s PV input specifications and the frame to the lid mounts.', 'Panel photographed. Ratings and frame dimensions pending.'),
      part('solar-mounts', null, 'Match the front tabs and rear straps to the panel frame and case. Verify clearance through the lid’s travel.', 'Mount shapes photographed. Hardware count, sizes and anchor positions pending.'),
      part('charge-controller', 1, 'Verify the controller’s PV input limits and charging profile against the selected panel and battery manuals.', 'Controller photographed. Model, ratings and terminals pending.'),
      part('battery', 1, 'Elgin 12 V AGM marking visible. Verify that the selected controller supports the battery’s charging requirements.', 'Battery photographed. Full model, capacity and terminal compatibility pending.'),
      part('antenna', 1, 'Match the antenna band and feed connector to the sender radio.', 'Lid-mounted whip photographed. Model, band specification and connector pending.'),
      part('charge-controller', null, 'Select leads after identifying component ratings, connectors and the space needed through the hinge travel.', 'Leads visible near the hinge and inside the case. Count, lengths, wire sizes and terminations pending.', { id: 'power-leads', name: 'Power leads' }),
    ],
  },
  {
    id: 'probes',
    title: 'Fit and identify the probes',
    purpose: 'Plan how each physical probe will reach the water and connect to its matching EZO circuit.',
    prerequisites: 'Identify the circuit labels and the actual probe models, connectors and underside fittings before selecting adapters.',
    tools: 'Calipers, removable cable labels and a worksheet for recording connections.',
    procedure: 'Make a record for each probe with its model, fitting, matching circuit and UART channel. Compare the photographed socket order with the board in front of you and leave fitting and channel entries pending until traced.',
    outcome: 'A probe-to-circuit inventory identifies what can be matched and what still needs tracing or measurement before fitting.',
    evidence: 'Photos show four EZO circuit positions and four underside fittings. The probe count by type, exact SKUs, adapter fit, cable routing and UART channel mapping are pending.',
    source: ['Circuit identification and underside evidence', 'interior'],
    parts: [
      part('enclosure-base', 4, 'Match each fitting to the enclosure opening and the measured diameter of its probe or adapter.', 'Four underside fittings are visible. Dimensions, thread or seal specification and probe assignments pending.', { id: 'underside-fittings', name: 'Underside probe fittings' }),
      ...buildSensors.flatMap(({ id, label, probeId }) => [
        part(id, 1, `Pair with a ${label} probe that meets the circuit manufacturer’s specifications.`, 'One circuit identified by photo and Atlas Scientific illustrations. Check the board marking and UART channel.'),
        part(probeId, null, `Use the ${label} EZO circuit’s requirements to verify the probe type, connector and fitting.`, 'Matching probe type documented. Installed model, quantity and fitting assignment pending.'),
      ]),
    ],
  },
] as const;

export type BuildStage = typeof buildStages[number];
export type InventoryId = BuildStage['parts'][number]['id'];
