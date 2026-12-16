import type { lessons } from './lesson-catalog';
import type { Lesson } from './lesson';

type TranslatedFields<T> = { [K in keyof T]: string };
type LessonCopy<L extends Lesson> = Pick<Lesson, 'title' | 'objective'> & {
  steps: {
    [S in L['steps'][number] as S['id']]: TranslatedFields<Omit<S, 'id' | 'parts'>>;
  };
} & (L extends { flow: infer F } ? { flow: TranslatedFields<F> } : { flow?: never });

export const lessonCopyPt = {
  'lessons/meet-the-waits-unit/': {
    title: 'Conheça a unidade WAITS',
    objective: 'Identifique as principais peças do WAITS e localize cada uma na tampa, dentro do gabinete e sob a base.',
    steps: {
      'closed-unit': {
        title: 'Gabinete fechado', view: 'Exterior do gabinete fechado',
        instruction: 'Encontre a alça e as duas travas. A alça marca a frente da unidade. Acompanhe a junção entre a tampa e a base ao redor do gabinete.',
      },
      'panel-and-antenna': {
        title: 'Painel e antena', view: 'Tampa vista de cima',
        instruction: 'Localize o painel solar acima da tampa e a antena de haste perto da borda traseira. O painel capta a energia do sol. A antena envia as transmissões LoRa a um receptor separado.',
      },
      'open-lid': {
        title: 'Tampa aberta', view: 'Gabinete aberto e dobradiça traseira',
        instruction: 'Encontre a dobradiça traseira entre a tampa e a base. Quando a tampa gira, o painel e a antena acompanham o movimento. Os componentes eletrônicos montados na base ficam no lugar.',
      },
      'sensing-and-control': {
        title: 'Medição e controle', view: 'Componentes de medição e controle no gabinete aberto',
        instruction: 'Com a alça voltada para você, localize a Tentacle Shield à esquerda e o transmissor ESP32 perto da frente. Procure o circuito EZO de pH vermelho no encaixe mais à direita da placa. O transmissor solicita as leituras digitais dos circuitos e as envia por LoRa.',
      },
      'power-inside': {
        title: 'Alimentação interna', view: 'Bateria e controlador de carga no gabinete aberto',
        instruction: 'Localize a bateria perto da traseira da base e o controlador de carga solar junto à parede direita. O controlador regula a carga da bateria a partir do painel solar. A bateria armazena energia para a unidade.',
      },
      'underside-fittings': {
        title: 'Passantes inferiores', view: 'Passantes das sondas sob a base',
        instruction: 'Observe por baixo da base a fileira de quatro passantes e os corpos das sondas entre os suportes laterais. Os passantes ligam o exterior do gabinete ao conjunto de sensores instalado dentro dele. Confira no protótipo os modelos das sondas e a qual passante cada uma está ligada.',
      },
    },
  },
  'lessons/ph-reading/': {
    title: 'Acompanhe uma leitura simulada de pH',
    objective: 'Veja como a tensão da sonda se transforma em uma leitura digital e acompanhe o pacote até um receptor LoRa separado.',
    flow: { label: 'Caminho do sinal' },
    steps: {
      probe: { title: 'Sonda na água', instruction: 'A ponta sensível entra em contato com a água. A sonda produz uma pequena tensão que varia com o pH da amostra. O cabo leva esse sinal analógico até o circuito EZO de pH.' },
      ezo: { title: 'Circuito EZO de pH', instruction: 'Dentro do gabinete, o circuito EZO converte a tensão da sonda em uma leitura digital de pH. Nesta simulação, ele devolve 7.00 quando o transmissor solicita a leitura.' },
      uart: { title: 'Seleção do canal UART', instruction: 'O transmissor identifica o tipo de circuito em cada canal do multiplexador UART. Seleciona o canal em que detectou o circuito EZO de pH, solicita uma leitura e recebe a resposta pela mesma conexão. Confira no protótipo o canal instalado.' },
      sender: { title: 'Transmissor ESP32', instruction: 'O ESP32 valida a resposta do EZO e escolhe o prefixo Ph: para esse tipo de circuito. Ao colocar o prefixo antes da leitura, forma o pacote simulado Ph:7.00.' },
      lora: { title: 'Enlace LoRa', instruction: 'O transmissor envia Ph:7.00 pelo rádio LoRa a 915 MHz. O pacote legado contém o prefixo de pH e a leitura. Ele não inclui identificação do transmissor ou da sonda, canal UART ou horário da medição.' },
      receiver: { title: 'Receptor separado', instruction: 'Um aparelho separado escuta os pacotes LoRa a 915 MHz. Nesta simulação, recebe Ph:7.00. O prefixo Ph: identifica o tipo da leitura, e o texto restante indica o valor. O encaminhamento e o armazenamento dependem da revisão do receptor e da instalação.' },
    },
  },
  'lessons/how-waits-gets-power/': {
    title: 'Como o WAITS recebe energia',
    objective: 'Acompanhe a conversão da luz solar em eletricidade, o armazenamento na bateria e o uso dessa energia pelos componentes do WAITS.',
    flow: { label: 'Fluxo de energia', caption: 'Fluxo funcional de energia no protótipo WAITS fotografado. A função dos terminais e o trajeto da alimentação até a eletrônica ainda precisam ser conferidos na bancada.' },
    steps: {
      'solar-panel': { title: 'Painel solar', instruction: 'O painel sobre a tampa converte a luz do sol em eletricidade. Quando há luz suficiente, fornece energia ao sistema de carga.' },
      'charge-controller': { title: 'Controlador de carga solar', instruction: 'O controlador azul junto à parede direita regula a carga da bateria com a energia recebida do painel solar.' },
      battery: { title: 'Bateria', instruction: 'A bateria perto da traseira do gabinete armazena energia. Essa reserva mantém a unidade funcionando quando há pouca luz solar ou após o anoitecer.' },
      electronics: { title: 'Eletrônica', instruction: 'Os componentes eletrônicos usam energia para medir a qualidade da água e enviar os dados. Os circuitos EZO na Tentacle Shield convertem os sinais das sondas em leituras. O transmissor ESP32 solicita as leituras e as envia por LoRa.' },
    },
  },
} satisfies { [L in typeof lessons[number] as L['path']]: LessonCopy<L> };
