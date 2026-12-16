import type { Lesson } from './lesson';

export const powerLesson = {
  path: 'lessons/how-waits-gets-power/',
  title: 'How WAITS gets power',
  objective: 'Follow how sunlight becomes electrical energy, how the battery stores it and what it powers inside the WAITS unit.',
  flow: {
    label: 'Functional power flow',
    caption: 'Functional power flow for the photographed WAITS prototype. Terminal assignments and the supply path to the electronics still need a bench check.',
  },
  steps: [
    {
      id: 'solar-panel',
      title: 'Solar panel',
      instruction: 'The panel above the lid converts sunlight into electricity. It supplies energy to the charging system when there is enough light.',
      parts: ['solar-panel'],
    },
    {
      id: 'charge-controller',
      title: 'Solar charge controller',
      instruction: 'The blue controller along the right wall manages how energy from the solar panel charges the battery.',
      parts: ['charge-controller'],
    },
    {
      id: 'battery',
      title: 'Battery',
      instruction: 'The battery near the rear of the enclosure stores energy. That reserve helps keep the unit running in weak sunlight or after dark.',
      parts: ['battery'],
    },
    {
      id: 'electronics',
      title: 'Electronics',
      instruction: 'The electronics use electrical power to measure water quality and send readings. The EZO circuits on the Tentacle Shield turn probe signals into readings, and the ESP32 sender requests those readings and transmits them over LoRa.',
      parts: ['esp32-sender', 'tentacle-shield'],
    },
  ],
} as const satisfies Lesson;
