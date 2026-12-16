import type { Language } from '../i18n/languages';
import { localizedText } from '../i18n/localized-text';
import { partsPt, categoriesPt, type PartText } from './parts-pt.ts';
import { categories, components, type Part } from './component-catalog.ts';
import { escapeHtml } from '../reference/html';
import { isPageAvailable } from '../routing/release-pages';
import { placementDiagram } from '../reference/placement-diagram';
import { componentLessonLinks } from '../lessons/lesson-catalog';

function sourceParagraph(source: Part['source'], translatedLabel?: string) {
  if (!source || !isPageAvailable(source[1])) return '';
  const [label, href] = source;
  return `<p><a href="${href}">${escapeHtml(translatedLabel ?? label)}</a></p>`;
}

export function renderComponentDetail(component: Part, language: Language = 'en') {
  const t = localizedText(language);
  const part: Part & Pick<PartText, 'sourceLabel' | 'evidenceSourceLabel'> = language === 'pt' ? { ...component, ...partsPt[component.id] } : component;
  const related = components.find(component => component.id === part.related);
  const lessonLinks = componentLessonLinks(part.id, language).map(({ href, label }) =>
    `<p><a href="${href}">${escapeHtml(label)}</a></p>`).join('');
  let visual = placementDiagram(part.id, undefined, language);
  if (part.visual?.src) {
    visual = `<img class="circuit-photo" src="${part.visual.src}" alt="${escapeHtml(part.visual.alt ?? '')}">`;
  } else if (part.visual?.steps) {
    visual = `<ol class="signal-diagram" role="list" aria-label="${escapeHtml(part.visual.label ?? t('Signal flow from the water sample to the circuit', 'Caminho do sinal da amostra de água até o circuito'))}">
        ${part.visual.steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}
      </ol>`;
  }
  const caption = part.visual?.caption ?? t('Original schematic based on WAITS reference photos. Relative placement is approximate.', 'Esquema baseado nas fotos de referência do WAITS. As posições são aproximadas.');

  return `<header class="detail-header">
    <h1>${escapeHtml(part.name)}</h1>
    <p>${escapeHtml(part.model ?? t(categories[part.category], categoriesPt[part.category]))}</p>
    ${lessonLinks}
  </header>
  <div class="detail-content">
    <figure>
      ${visual}
      <figcaption>${escapeHtml(caption)}</figcaption>
    </figure>
    <div class="detail-copy">
      <section>
        <h2>${t('What it does', 'Função')}</h2>
        <p>${escapeHtml(part.purpose)}</p>
        ${part.quantity ? `<p><strong>${t('Measured quantity:', 'Grandeza medida:')}</strong> ${escapeHtml(part.quantity)}.</p>` : ''}
        ${related ? `<p>${t('Related component', 'Componente relacionado')} <a href="../${related.id}/">${escapeHtml(t(related.name, partsPt[related.id]?.name))}</a></p>` : ''}
      </section>
      <section>
        <h2>${t('Placement and evidence', 'Posição e evidências')}</h2>
        <p class="placement">${escapeHtml(part.placement ?? '')}</p>
        <p>${escapeHtml(part.evidence)}</p>
        ${sourceParagraph(part.source, part.sourceLabel)}
        ${sourceParagraph(part.evidenceSource, part.evidenceSourceLabel)}
      </section>
    </div>
  </div>`;
}
