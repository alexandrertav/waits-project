import type { Lesson } from './lesson';

const reading = '7.00';
const payload = `Ph:${reading}`;

export const phLesson = {
  path: 'lessons/ph-reading/',
  title: 'Follow a simulated pH reading',
  objective: 'Trace how a voltage at the probe becomes a digital reading, then follow the packet to a separate LoRa receiver.',
  flow: { label: 'Signal path' },
  steps: [
    {
      id: 'probe',
      title: 'Probe in water',
      instruction: 'The sensing tip contacts the water. The probe produces a small voltage that varies with the sample’s pH and carries that analog signal along its cable to the pH EZO circuit.',
      parts: ['probe-ph'],
    },
    {
      id: 'ezo',
      title: 'pH EZO circuit',
      instruction: `Inside the enclosure, the EZO circuit converts the probe’s voltage into a digital pH reading. In this simulation, it returns ${reading} when the sender requests a reading.`,
      parts: ['ezo-ph'],
    },
    {
      id: 'uart',
      title: 'UART selection',
      instruction: 'The sender discovers the circuit type on each UART multiplexer channel. It selects the channel where it detected the pH EZO circuit, requests a reading and receives the reply on that same connection. The installed channel assignment needs a physical check.',
      parts: ['uart-multiplexing'],
    },
    {
      id: 'sender',
      title: 'ESP32 sender',
      instruction: `The ESP32 validates the EZO reply and chooses Ph: as the prefix for this circuit type. It places the prefix directly before the reading, forming the simulated packet ${payload}.`,
      parts: ['esp32-sender'],
    },
    {
      id: 'lora',
      title: 'LoRa link',
      instruction: `The sender transmits ${payload} over its 915 MHz LoRa radio link. The legacy payload contains the pH prefix and reading. It carries no sender ID, probe ID, UART channel or measurement time.`,
      parts: ['antenna'],
    },
    {
      id: 'receiver',
      title: 'Separate receiver',
      instruction: `A separate device listens for LoRa packets at 915 MHz. In this simulated reception, it receives ${payload}. The Ph: prefix identifies the reading type and the remaining text is the value. Forwarding and storage depend on the receiver revision and deployment.`,
      parts: ['lora-receiver'],
    },
  ],
} as const satisfies Lesson;
