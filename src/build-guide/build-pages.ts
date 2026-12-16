import type { Language } from '../i18n/languages';
import { localizedBuildStages } from './build-guide-pt';
import { localizedText } from '../i18n/localized-text';
import { partsPt } from '../catalog/parts-pt.ts';
import { buildReference } from './build-guide';
import { componentPath } from '../catalog/component-catalog.ts';
import { escapeHtml } from '../reference/html';
import { placementDiagram } from '../reference/placement-diagram';

type LocalizedStage = ReturnType<typeof localizedBuildStages>[number];

function stageNotes(stage: LocalizedStage, language: Language) {
  const t = localizedText(language);
  return `<details class="stage-notes">
    <summary>${t("Tools and bench notes", "Ferramentas e notas de bancada")}</summary>
    <div class="detail-content">
      <figure>
        ${placementDiagram(stage.parts.flatMap(({ id, component }) => id === component.id ? [component.id] : []), undefined, language)}
        <figcaption>${t("Illustrative placement in the open sender enclosure.", "Posição aproximada das peças no gabinete aberto do transmissor.")}</figcaption>
      </figure>
      <dl class="build-fields">
        <dt>${t("Purpose", "Finalidade")}</dt><dd>${escapeHtml(stage.purpose)}</dd>
        <dt>${t("Prerequisites", "Pré-requisitos")}</dt><dd>${escapeHtml(stage.prerequisites)}</dd>
        <dt>${t("Tools", "Ferramentas")}</dt><dd>${escapeHtml(stage.tools)}</dd>
        <dt>${t("Illustrative procedure", "Procedimento ilustrativo")}</dt><dd>${escapeHtml(stage.procedure)}</dd>
        <dt>${t("Expected outcome", "Resultado esperado")}</dt><dd>${escapeHtml(stage.outcome)}</dd>
        <dt>${t("Evidence", "Evidências")}</dt><dd>${escapeHtml(stage.evidence)} <a href="/about/#${stage.source[1]}">${escapeHtml(stage.source[0])}</a></dd>
      </dl>
    </div>
  </details>`;
}

export function renderBuildPartsList(language: Language = 'en') {
  const t = localizedText(language);
  const buildStages = localizedBuildStages(language);
  const referenceLabel = `${t(buildReference.name, 'Protótipo do transmissor WAITS fotografado')} · <strong>${t(buildReference.revision, 'Revisão do hardware a confirmar')}</strong>`;
  return `<header class="detail-header" id="reference">
    <h1>${t("Parts and tools", "Peças e ferramentas")}</h1>
    <p>${referenceLabel}</p>
    <p>${t('The <a href="/about/#exterior">WAITS assembly study</a> documents the yellow solar-powered sender. The <a href="/components/lora-receiver/">LoRa receiver</a> is a separate device. Verify wiring, machining and hardware fit against the revision on your bench.', 'O <a href="/about/#exterior">estudo de montagem do WAITS</a> documenta o transmissor amarelo alimentado por energia solar. O <a href="/components/lora-receiver/">receptor LoRa</a> é um aparelho separado. Confira a fiação, a usinagem e o encaixe das peças na revisão que está na bancada.')}</p>
    <p>${t("Quantities reflect what can be counted in the reference photos. Pending rows need a physical inventory. Check compatibility against the marked models and measurements before ordering parts.", "As quantidades correspondem às peças visíveis nas fotos de referência. Os itens pendentes precisam ser contados na bancada. Antes de encomendar peças, confira a compatibilidade com os modelos identificados e as medidas reais.")}</p>
    <p class="print-instructions">${t("Use your browser’s Print command to print or save this list.", "Use o comando Imprimir do navegador para imprimir ou salvar esta lista.")}</p>
  </header>
  <nav class="build-sequence" aria-label="${t('Build stages', 'Etapas da montagem')}">
    ${buildStages.map(stage => `<a href="#${stage.id}">${escapeHtml(stage.title)}</a>`).join('')}
  </nav>
  ${buildStages.map(stage => `<section id="${stage.id}" aria-labelledby="${stage.id}-title">
    <h2 id="${stage.id}-title">${escapeHtml(stage.title)}</h2>
    ${stageNotes(stage, language)}
    <table aria-labelledby="${stage.id}-title">
    <thead>
      <tr><th scope="col">${t("Part", "Peça")}</th><th scope="col">${t("Qty.", "Qtd.")}</th><th scope="col">${t("Compatibility and evidence", "Compatibilidade e evidências")}</th></tr>
    </thead>
    <tbody>
      ${stage.parts.map(({ id, name, component, count, compatibility, evidence }) => `<tr id="${id}">
        <th scope="row">
          ${id === component.id ? `<a href="../../${componentPath(component)}">${escapeHtml(name)}</a>` : escapeHtml(name)}
          <code>${escapeHtml(id)}</code>
        </th>
        <td>${count ?? t('Pending', 'Pendente')}</td>
        <td>
          <p>${escapeHtml(compatibility)}</p>
          ${'exampleModel' in component && component.exampleModel ? `<p>${t('Documented example model', 'Exemplo de modelo documentado')} <strong>${escapeHtml(component.exampleModel)}</strong>.</p>` : ''}
          <p class="part-evidence">${escapeHtml(evidence)}${id === component.id ? '' : ` ${t('See', 'Consulte')} <a href="../../${componentPath(component)}">${escapeHtml(t(component.name, partsPt[component.id]?.name))}</a>.`}</p>
        </td>
      </tr>`).join('')}
    </tbody>
  </table></section>`).join('')}`;
}
