import type { Language } from '../i18n/languages';
import type { PartId } from '../catalog/component-catalog';
import type { Lesson, LessonStep } from './lesson';
import { lessonCopyPt } from './lesson-copy-pt';
import { isPageAvailable } from '../routing/release-pages';
import { phLesson } from './ph-lesson';
import { powerLesson } from './power-lesson';

export const assemblyLesson = {
  path: 'lessons/meet-the-waits-unit/',
  title: 'Meet the WAITS unit',
  objective: 'Identify the main parts of the WAITS unit and locate them on the lid, inside the enclosure and underneath the base.',
  steps: [
    {
      id: 'closed-unit',
      title: 'Closed unit',
      view: 'Closed unit exterior',
      instruction: 'Find the handle and the two latches. The handle marks the front of the unit. Follow the seam between the lid and the base around the case.',
      parts: ['enclosure-base'],
    },
    {
      id: 'panel-and-antenna',
      title: 'Panel and antenna',
      view: 'Lid exterior from above',
      instruction: 'Look above the lid for the solar panel and near the rear edge for the whip antenna. The panel collects energy from sunlight. The antenna carries the sender’s LoRa transmissions to the separate receiver.',
      parts: ['solar-panel', 'solar-mounts', 'antenna'],
    },
    {
      id: 'open-lid',
      title: 'Open lid',
      view: 'Open enclosure and rear hinge',
      instruction: 'Find the rear hinge between the lid and the base. As the lid pivots, the panel and antenna move with it. The electronics mounted inside the base stay in place.',
      parts: ['enclosure-lid', 'rear-hinge'],
    },
    {
      id: 'sensing-and-control',
      title: 'Sensing and control',
      view: 'Sensing and control inside the open enclosure',
      instruction: 'With the handle nearest you, find the Tentacle Shield on the left and the ESP32 sender near the front. Look for the red pH EZO circuit in the rightmost socket on the shield. The sender requests digital readings from the circuits and transmits them over LoRa.',
      parts: ['tentacle-shield', 'ezo-ph', 'esp32-sender'],
    },
    {
      id: 'power-inside',
      title: 'Power inside',
      view: 'Battery and charge controller inside the open enclosure',
      instruction: 'Look for the battery toward the rear of the base and the solar charge controller along the right wall. The controller manages battery charging from the solar panel. The battery stores energy for the unit.',
      parts: ['battery', 'charge-controller'],
    },
    {
      id: 'underside-fittings',
      title: 'Underside fittings',
      view: 'Probe fittings beneath the base',
      instruction: 'Look below the base for the row of four visible fittings and probe bodies between the side supports. These fittings connect the outside of the enclosure with the sensor installation inside. The exact probe models and fitting assignments still need to be checked on the physical unit.',
      parts: ['probe-ph'],
    },
  ],
} as const satisfies Lesson;

export const lessons = [assemblyLesson, phLesson, powerLesson] as const;

type StepId = typeof lessons[number]['steps'][number]['id'];
type StepTranslations = Partial<Record<StepId, Omit<LessonStep, 'id' | 'parts'>>>;

export function localizedLessons(language: Language): readonly Lesson[] {
  if (language !== 'pt') return lessons;
  return lessons.map(lesson => {
    const copy = lessonCopyPt[lesson.path];
    const translations: StepTranslations = copy.steps;
    const steps = lesson.steps.map(step => {
      const text = translations[step.id];
      if (!text) throw new Error(`Missing Portuguese step: ${lesson.path}#${step.id}`);
      return { ...step, ...text };
    });
    return { ...lesson, ...copy, steps };
  });
}

export function componentLessonLinks(partId: PartId, language: Language = 'en') {
  if (!isPageAvailable('/lessons/')) return [];
  return localizedLessons(language).flatMap(lesson => {
    const step = lesson.steps.find(item => item.parts.some(id => id === partId));
    if (!step) return [];
    return [{
      href: `/${lesson.path}#${step.id}`,
      label: lesson.path === assemblyLesson.path ? `${language === 'pt' ? 'Voltar à lição' : 'Return to lesson'}: ${step.title}` : `${lesson.title} · ${step.title}`,
    }];
  });
}
