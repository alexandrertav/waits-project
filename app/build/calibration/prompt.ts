import type { GuideText, PhoneEntry } from './guide-copy';
import { practiceSensor, type Practice } from './practice';
import type { CalibrationReference } from './references';

export function promptFor(state: Practice, entry: PhoneEntry, reference: CalibrationReference, t: GuideText): [string, string] {
  const { stage, screen, run } = state;
  const sensor = practiceSensor(state);
  const label = reference.active?.label;
  switch (stage) {
    case 'ready': return [t('Ready to calibrate?', 'Está pronto para calibrar?'), t('Start with the phone on the bench. You’ll use it to choose a sensor and check its reading against a known reference.', 'Comece pelo celular da bancada. Com ele, você vai escolher um sensor e conferir a leitura usando uma referência conhecida.')];
    case 'pickup': return [t('Pick up the phone', 'Pegue o celular'), t('The sender’s calibration panel opens on this phone.', 'É neste celular que você vai abrir o painel de calibração do sender.')];
    case 'bottle': return [t('Pick the ', 'Pegue o pote ') + label, t('You chose the reference on the phone. Now tap the jar with the matching label on the bench.', 'Você escolheu a referência no celular. Agora toque no pote da bancada que tem esse valor no rótulo.')];
    case 'sensor': return [t('Touch the ' + sensor + ' sensor', 'Toque no sensor ' + sensor), run.liquid
      ? t('Tap the probe under the case to immerse its tip in ' + label + '.', 'Com o pote ' + label + ' em mãos, toque na sonda sob a caixa para mergulhar a ponta na solução.') : reference.instruction];
    case 'attach': return [run.liquid ? t('Fitting the jar', 'Encaixando o pote') : t('Preparing the sensor', 'Preparando o sensor'), t('Next, you’ll watch the reading settle on the phone.', 'Em seguida, você vai acompanhar a estabilização da leitura no celular.')];
    case 'return': return [t('Put the jar back', 'Guarde o pote'), t('Touch the marked spot on the bench to return ', 'Toque no lugar marcado na bancada para devolver o pote ') + label + '.'];
    case 'putback': case 'released': return [t('Finishing the procedure', 'Finalizando o procedimento'), ''];
    case 'done': return [t('Calibration complete', 'Calibração concluída'), t('Choose another sensor to practice again.', 'Escolha outra sonda para repetir a prática.')];
  }
  if (entry === 'wifi') return [t('Connect to the sender', 'Conecte-se ao sender'), t('With the phone in hand, tap WAITS-ESP32 in the Wi-Fi list. This connects you directly to the sender.', 'Com o celular em mãos, toque em WAITS-ESP32 na lista de Wi-Fi. Essa rede conecta você diretamente ao sender.')];
  if (entry === 'browser') return [t('Open the local address', 'Abra o endereço local'), t('You’re on the sender’s network. Tap “Open address” to access its panel at 192.168.4.1.', 'Você já está na rede do sender. Toque em “Abrir endereço” para acessar o painel em 192.168.4.1.')];
  if (screen.phase === 'prepare') {
    if (screen.cue === 'continue') return [t('Check the reference', 'Confira a referência'), t('You selected ', 'Você selecionou ') + (sensor === 'RTD' ? screen.temperature + ' °C' : screen.selected) + t('. Tap “Continuar” to use this reference.', '. Toque em “Continuar” para usar essa referência.')];
    if (sensor === 'RTD') return [t('Enter the reference temperature', 'Informe a temperatura de referência'), screen.cue === 'temperature'
      ? t('Enter the temperature measured by your reference in °C.', 'Digite a temperatura medida pela sua referência, em °C.')
      : t('Tap “Calibrar temperatura” to enter the value measured by your reference.', 'Toque em “Calibrar temperatura” para informar o valor medido pela sua referência.')];
    return [t('Choose the calibration point', 'Escolha o ponto de calibração'), sensor === 'pH'
      ? t('Tap the point you want to prepare. For three-point pH, the sequence is 7.00, 4.00, then 10.00.', 'Toque no ponto que vai preparar. Para pH em três pontos, a sequência é 7,00, 4,00 e 10,00.')
      : t('Select a reference for ' + sensor + ' and tap “Continuar”.', 'Selecione a referência de ' + sensor + ' e toque em “Continuar”.')];
  }
  if (screen.phase === 'observe') return [t('Watch the reading', 'Acompanhe a leitura'), screen.cue === 'review' ? t('The reading is stable. Tap “Revisar calibração” to check the point.', 'A leitura estabilizou. Toque em “Revisar calibração” para conferir o ponto.') : t('The phone is taking samples. Watch how the value changes while you wait for it to settle.', 'O celular está recebendo as amostras. Observe como o valor muda até a leitura estabilizar.')];
  if (screen.phase === 'confirm') return [t('Review and confirm', 'Revise e confirme'), screen.cue === 'execute' ? t('Tap “Executar calibração” to send the calibration command to the simulated sensor.', 'Toque em “Executar calibração” para enviar o comando ao sensor simulado.') : t('Check the sensor, channel and reference, then tick the confirmation box.', 'Confira o sensor, o canal e a referência. Depois, marque a caixa de confirmação.')];
  if (screen.phase === 'result') return [t('Check the result', 'Confira o resultado'), t('Read the acknowledgement and subsequent reading. Finish or select the next point.', 'Confira a confirmação e a leitura posterior. Conclua ou selecione o próximo ponto.')];
  if (screen.phase === 'select') return screen.cue === 'start'
    ? [t('Open the sensor', 'Abra o sensor escolhido'), t('Check the channel on the selected card, then tap “Iniciar calibração”.', 'Confira o canal no cartão selecionado e toque em “Iniciar calibração”.')]
    : [t('Select a sensor', 'Selecione um sensor'), t('Each card shows a connected probe and its channel. Tap the one you want to calibrate.', 'Cada cartão mostra uma sonda conectada e seu canal. Toque na que você quer calibrar.')];
  return [t('Find the sensors', 'Localize os sensores'), t('Tap “Vamos calibrar” to see the sensors connected to the sender.', 'Toque em “Vamos calibrar” para ver os sensores conectados ao sender.')];
}

export function promptContext(state: Practice, entry: PhoneEntry, t: GuideText) {
  const { stage, screen } = state;
  if (stage === 'ready' || stage === 'done') return {};
  const bench = ['bottle', 'sensor', 'attach', 'return', 'putback'].includes(stage);
  const inProcedure = entry === 'panel' && (bench || ['prepare', 'observe', 'confirm', 'result'].includes(screen.phase));
  return { label: bench ? t('On the bench', 'Na bancada') : t('On the phone', 'No celular'), sensor: inProcedure ? practiceSensor(state) : '' };
}
