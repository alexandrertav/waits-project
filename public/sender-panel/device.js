// Generated from scripts/sender-device.ts by npm run build:sender-device.
// In-memory device for the embedded sender dashboard. The frame's CSP blocks network connections.
(() => {
    const types = ['pH', 'EC', 'DO', 'RTD'];
    const defaults = [7.02, 1413, 8.24, 23.75];
    let channel = 0;
    let sample = 0;
    let prepared = false;
    let selected = '';
    let temperature = '';
    let sensor = 'pH';
    let lastMessage = '';
    let releasingResult = false;
    function benchState() {
        const has = (id) => document.getElementById(id);
        let phase = 'scan';
        if (has('result-title'))
            phase = 'result';
        else if (has('step-3-title'))
            phase = 'confirm';
        else if (has('step-2-title'))
            phase = 'observe';
        else if (has('step-1-title'))
            phase = 'prepare';
        else if (document.querySelector('.sensor-interactive-card'))
            phase = 'select';
        if (phase === 'prepare') {
            const title = document.querySelector('header')?.textContent || '';
            sensor = types.find(type => title.includes('Calibração de ' + type)) || sensor;
            const option = document.querySelector('.calibration-option-interactive[aria-pressed="true"] .font-semibold');
            const label = option?.textContent || '';
            const value = document.querySelector('#reference-temperature')?.value || '';
            if (label !== selected || value !== temperature)
                prepared = false;
            selected = label;
            temperature = value;
        }
        else if (phase === 'scan' || phase === 'select') {
            selected = '';
            prepared = false;
        }
        return { phase, sensor, selected, temperature, prepared };
    }
    function markNextControls(phase) {
        const buttons = Array.from(document.querySelectorAll('button:not(:disabled)'));
        const named = (name) => buttons.filter(button => button.textContent.trim() === name);
        let step;
        let targets = [];
        switch (phase) {
            case 'scan':
                step = { phase, cue: phase };
                targets = named('Vamos calibrar');
                break;
            case 'select':
                targets = named('Iniciar calibração');
                step = { phase, cue: targets.length ? 'start' : phase };
                if (!targets.length)
                    targets = buttons.filter(button => button.matches('.sensor-interactive-card'));
                break;
            case 'prepare': {
                const input = document.getElementById('reference-temperature');
                targets = named('Continuar');
                step = { phase, cue: targets.length ? 'continue' : input ? 'temperature' : phase };
                if (!targets.length && input) {
                    targets = [input];
                }
                else if (!targets.length)
                    targets = buttons.filter(button => button.matches('.calibration-option-interactive') && !button.closest('details'));
                break;
            }
            case 'observe':
                targets = named('Revisar calibração');
                step = { phase, cue: targets.length ? 'review' : phase };
                break;
            case 'confirm': {
                const checkbox = document.querySelector('input[type="checkbox"]:not(:disabled)');
                if (checkbox && !checkbox.checked) {
                    step = { phase, cue: phase };
                    targets = [checkbox.closest('label') ?? checkbox];
                }
                else {
                    step = { phase, cue: 'execute' };
                    targets = named('Executar calibração');
                }
                break;
            }
            case 'result':
                step = { phase, cue: phase };
                targets = buttons.filter(button => button.closest('.action-dock'));
                break;
        }
        for (const old of document.querySelectorAll('[data-cal-cue]')) {
            if (!targets.includes(old))
                old.removeAttribute('data-cal-cue');
        }
        for (const target of targets) {
            if (!target.hasAttribute('data-cal-cue'))
                target.setAttribute('data-cal-cue', '');
        }
        return step;
    }
    function publish() {
        const state = benchState();
        if (state.phase === 'scan') {
            const button = Array.from(document.querySelectorAll('button')).find(item => item.textContent.trim() === 'Localizar sensores');
            const label = button && Array.from(button.childNodes).find(node => node.nodeType === Node.TEXT_NODE && node.textContent?.includes('Localizar sensores'));
            if (label)
                label.textContent = 'Vamos calibrar';
            const inventory = Array.from(document.querySelectorAll('section p')).find(item => item.textContent.startsWith('Sensores compatíveis:'));
            if (inventory)
                inventory.textContent = 'Sensores nesta bancada: ' + new Intl.ListFormat('pt-BR').format(types) + '.';
        }
        if (state.sensor === 'RTD' && ['prepare', 'confirm'].includes(state.phase)) {
            const help = Array.from(document.querySelectorAll('details p')).find(item => item.textContent.startsWith('Use um banho ou referência térmica'));
            if (help)
                help.textContent = 'Use a temperatura medida por uma referência térmica estável.';
        }
        const screen = { ...state, ...markNextControls(state.phase) };
        const message = JSON.stringify(screen);
        if (message === lastMessage)
            return;
        lastMessage = message;
        parent.postMessage({ type: 'sender-screen', ...screen }, location.origin);
    }
    window.addEventListener('message', (event) => {
        if (event.source !== parent || event.origin !== location.origin)
            return;
        const data = event.data;
        if (!data || typeof data !== 'object' || !('type' in data))
            return;
        if (data.type === 'prepare-probe' && selected && 'selected' in data && data.selected === selected) {
            prepared = true;
            sample = 0;
        }
        if (data.type === 'release-result' && 'exit' in data && (data.exit === 'next' || data.exit === 'done') && document.getElementById('result-title')) {
            const labels = data.exit === 'next' ? ['Calibrar próximo ponto', 'Preparar nova calibração'] : ['Concluir'];
            releasingResult = true;
            Array.from(document.querySelectorAll('button')).find(button => labels.includes(button.textContent.trim()))?.click();
            releasingResult = false;
        }
        lastMessage = '';
        publish();
    });
    document.addEventListener('DOMContentLoaded', () => {
        new MutationObserver(publish).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
        publish();
    });
    document.addEventListener('input', () => queueMicrotask(publish));
    document.addEventListener('click', event => {
        if (!(event.target instanceof Element))
            return;
        const label = event.target.closest('button')?.textContent.trim();
        if (label && !releasingResult && document.getElementById('result-title') && ['Concluir', 'Calibrar próximo ponto', 'Preparar nova calibração'].includes(label)) {
            event.preventDefault();
            event.stopImmediatePropagation();
            parent.postMessage({ type: 'sender-result-action', exit: label === 'Concluir' ? 'done' : 'next' }, location.origin);
        }
    }, true);
    function reading(index) {
        if (!selected || index !== types.indexOf(sensor))
            return defaults[index];
        let target = Number(selected.match(/\d+(?:\.\d+)?/)?.[0] || defaults[index]);
        const reference = thermalReference();
        if (reference)
            return Number(reference).toFixed(2);
        if (/seco|zero/i.test(selected))
            target = 0;
        sample++;
        if (prepared || selected.startsWith('Limpar'))
            return target.toFixed(2);
        const swing = [0.6, 400, 1.2, 0.8][index];
        return (target + (sample % 2 ? swing : 0)).toFixed(2);
    }
    function thermalReference() {
        return sensor === 'RTD' && selected === 'Calibrar temperatura' ? temperature.trim().replace(',', '.') : '';
    }
    window.fetch = async (input) => {
        const { pathname, searchParams } = new URL(input instanceof Request ? input.url : input, location.href);
        const index = Number(searchParams.get('c') ?? channel);
        if (!Number.isInteger(index) || !types[index])
            return new Response('Unknown channel', { status: 400 });
        const status = () => 'channel:' + channel + '\ntype:EZO ' + types[channel] + '\nversion:2.0\noperation_mode:interface';
        switch (pathname) {
            case '/status': return new Response(status());
            case '/scan': return new Response(types.map((name, i) => 'CH ' + i + ': EZO ' + name + ' (v2.0)').join('\n'));
            case '/channel':
                channel = index;
                return new Response(status());
            case '/read': return new Response(String(reading(index)));
            case '/command': {
                const command = searchParams.get('cmd');
                const reference = thermalReference();
                const thermal = reference !== '' && Number.isFinite(Number(reference)) && command === 'cal,' + reference;
                const valid = (prepared || thermal || command === 'cal,clear') && index === channel && searchParams.get('type') === 'EZO ' + types[channel];
                return new Response(valid ? '*OK' : '*ER', { status: valid ? 200 : 400 });
            }
            default: return new Response('Calibration practice only', { status: 404 });
        }
    };
})();
