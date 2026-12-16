import type { PartId } from '../catalog/component-catalog';
import type { Language } from '../i18n/languages';
import { photographedCircuits } from '../catalog/sensor-components.ts';

const diagramCopy = {
  en: {
    sockets: 'Circuit sockets, left to right', circuit: (label: string) => `${label} EZO circuit`,
    diagram: 'Schematic top view of the open sender enclosure', lid: 'Lid',
    panel: 'Solar panel on the exterior', antenna: 'Antenna near the rear edge',
    mounts: 'Solar panel mounts', hinge: 'Rear hinge', base: 'Base', battery: 'Battery',
    chargeController: 'Solar charge controller', sender: 'ESP32 sender', handle: 'Handle',
  },
  pt: {
    sockets: 'Encaixes dos circuitos, da esquerda para a direita', circuit: (label: string) => `Circuito EZO de ${label}`,
    diagram: 'Vista esquemática superior da caixa aberta do transmissor', lid: 'Tampa',
    panel: 'Painel solar na parte externa', antenna: 'Antena junto à borda traseira',
    mounts: 'Suportes do painel solar', hinge: 'Dobradiça traseira', base: 'Base', battery: 'Bateria',
    chargeController: 'Controlador de carga solar', sender: 'Transmissor ESP32', handle: 'Alça',
  },
};

type Selection = PartId | readonly PartId[];
type DiagramOptions = { selected?: Selection; linkRoot?: string; language?: Language };

function highlights(selection: Selection, id: PartId) {
  return typeof selection === 'string' ? selection === id : selection.includes(id);
}

export function circuitSockets({ selected = [], linkRoot, language = 'en' }: DiagramOptions = {}) {
  const copy = diagramCopy[language];
  const sockets = photographedCircuits.map(({ id, label, color }) => {
    const attributes = `data-part="${id}" style="--circuit-color: ${color}"${highlights(selected, id) ? ' data-highlight' : ''}`;
    return linkRoot
      ? `<a href="${linkRoot}${id}/" ${attributes} aria-label="${copy.circuit(label)}">${label}</a>`
      : `<span ${attributes}>${label}</span>`;
  });
  return `<div class="diagram-circuits" role="group" aria-label="${copy.sockets}">${sockets.join('')}</div>`;
}

export function placementDiagram(selected: Selection = [], linkRoot?: string, language: Language = 'en') {
  const copy = diagramCopy[language];
  const part = (id: PartId, label: string) => `<span data-part="${id}"${highlights(selected, id) ? ' data-highlight' : ''}>${label}</span>`;
  return `<div class="placement-diagram" role="group" aria-label="${copy.diagram}">
    <div class="placement-lid">
      ${part('enclosure-lid', copy.lid)}
      ${part('solar-panel', copy.panel)}
      ${part('antenna', copy.antenna)}
      ${part('solar-mounts', copy.mounts)}
    </div>
    <div class="placement-hinge">${part('rear-hinge', copy.hinge)}</div>
    <div class="placement-base">
      ${part('enclosure-base', copy.base)}
      <div class="placement-interior">
        ${part('battery', copy.battery)}
        <div class="placement-shield">
          ${part('tentacle-shield', 'Tentacle Shield')}
          ${circuitSockets({ selected, linkRoot, language })}
        </div>
        ${part('charge-controller', copy.chargeController)}
        ${part('esp32-sender', copy.sender)}
      </div>
      <span>${copy.handle}</span>
    </div>
  </div>`;
}
