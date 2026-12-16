import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { lightStage } from '../../../src/graphics/stage-light';
import { paintPhone } from './phone-screen';
import { disposeGroup, makeBench, makeBottle, makePhone, vec } from './bench-objects';
import { probeOrder, type CalibrationReference } from './references';
import { isArrival, practiceSensor, type Practice, type BenchPick, type Arrival } from './practice';

export type BenchData = { state: Practice; reference: CalibrationReference };
type BenchHandlers = { pick: (target: BenchPick) => void; arrived: (stage: Arrival) => void; lost: () => void };

const phoneHome = vec(-.62, .103, 1.72);
const lying = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, -.23));
const smooth = (t: number) => t * t * (3 - 2 * t);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function benchLayout(host: HTMLDivElement) {
  const guide = host.closest('.cal-guide');
  const overlay = guide?.querySelector<HTMLElement>('.cal-phone-area');
  const prompt = guide?.querySelector<HTMLElement>('.cal-prompt');
  if (!guide || !overlay || !prompt) throw new Error('Calibration guide layout unavailable');
  return { guide, overlay, prompt };
}

export function startBench(host: HTMLDivElement, handlers: BenchHandlers) {
  const { guide, overlay, prompt } = benchLayout(host);
  const handset = overlay.querySelector('.cal-handset');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e5e4d7');
  scene.fog = new THREE.Fog('#e5e4d7', 35, 90);
  const { light, ambient } = lightStage(renderer, scene);
  light.position.set(-4, 8, 3);
  ambient.intensity = 1.65;
  renderer.toneMappingExposure = 1.03;
  const tips = makeBench(scene);
  const { phone, map, display } = makePhone(scene);
  phone.position.copy(phoneHome);
  phone.quaternion.copy(lying);
  const camera = new THREE.PerspectiveCamera(34, 1, .05, 140);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = controls.enableZoom = false;
  controls.minPolarAngle = .28;
  controls.maxPolarAngle = Math.PI * .49;
  let width = 1, height = 1, animation = 0, signature = '', lastPose = '';
  let bottles: ReturnType<typeof makeBottle>[] = [];
  let current: BenchData | undefined;
  const picks = new WeakMap<THREE.Object3D, BenchPick>();
  let animating = false;
  const errorMaterial = new THREE.MeshStandardMaterial({ color: '#d93736', roughness: .6 });
  const originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const pixel = (world: THREE.Vector3) => {
    const p = world.clone().project(camera);
    return { x: (1 + p.x) * width / 2, y: (1 - p.y) * height / 2 };
  };

  function heldPosition() {
    const narrow = width < 700 && !(height <= 480 && width > height);
    const top = 60;
    const available = height - top - prompt.offsetHeight - 24;
    const screenWidth = Math.min(narrow ? width * .89 : width * .42, narrow ? available * .49 : (height - 92) * .50, 378);
    const x = narrow ? .5 : (prompt.offsetLeft - 28 - screenWidth / 2) / width;
    const y = narrow ? (top + available / 2) / height : .51;
    const focal = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const d = focal * .98 / Math.max(80, screenWidth);
    return camera.localToWorld(vec((x - .5) * width * d / focal, (.5 - y) * height * d / focal, -d));
  }
  function positionOverlays() {
    if (!current) return;
    const { stage } = current.state;
    if (stage === 'phone' && !animating) {
      const a = pixel(phone.localToWorld(vec(-.445, .88, .071)));
      const b = pixel(phone.localToWorld(vec(.445, -.88, .071)));
      overlay.style.left = a.x + 'px'; overlay.style.top = a.y + 'px';
      overlay.style.width = (b.x - a.x) + 'px'; overlay.style.height = (b.y - a.y) + 'px';
      overlay.style.setProperty('--screen-scale', String(Math.min(1, (b.x - a.x) / 322)));
    }
    overlay.dataset.aligned = String(stage === 'phone' && !animating);
    display.visible = overlay.dataset.aligned !== 'true';
    for (const button of guide.querySelectorAll<HTMLButtonElement>('[data-pick-kind]')) {
      const kind = button.dataset.pickKind, value = button.dataset.pickValue;
      const jar = bottles.find(b => b.label === value);
      const tip = tips[probeOrder.findIndex(name => name === value)];
      const point = kind === 'sensor' ? tip?.point.clone().add(vec(0, .06, 0))
        : kind === 'bottle' ? jar?.jar.position.clone().add(vec(0, .34, 0)) : jar?.home;
      if (!point) continue;
      const { x, y } = pixel(point);
      button.style.left = x + 'px'; button.style.top = y + 'px';
    }
  }
  function render() {
    camera.updateMatrixWorld();
    positionOverlays();
    renderer.render(scene, camera);
  }
  controls.addEventListener('change', render);

  function cameraPose(stage: Practice['stage']) {
    const narrow = width < 700;
    const portView = stage === 'sensor' || stage === 'attach';
    const target = portView ? vec(-1.03, 1.19, -.15) : vec(-.13, 1.35, .15);
    let offset;
    if (portView) offset = vec(.35, .16, 4.7).multiplyScalar(Math.max(1, .71 / camera.aspect));
    else if (['bottle', 'return', 'putback'].includes(stage)) {
      if (narrow) target.set(.95, 1, .45);
      offset = vec(1.10, 2.1, 7.1).multiplyScalar(Math.max(1, .95 / camera.aspect));
    } else {
      offset = vec(3.2, 4.2, 10.0).multiplyScalar(Math.max(1, .84 / camera.aspect));
      if (stage === 'ready') {
        target.y += .44;
        if (!narrow) target.x -= .82;
        offset.multiplyScalar(1.09);
      }
    }
    return { target, eye: target.clone().add(offset) };
  }
  function setupObjects({ reference }: BenchData) {
    const key = JSON.stringify(reference.bottles);
    if (key !== signature) {
      for (const { jar, slot } of bottles) {
        scene.remove(jar, slot); disposeGroup(jar); disposeGroup(slot);
      }
      signature = key;
      bottles = reference.bottles.map((item, i) => {
        const bottle = makeBottle(scene, item, vec(.58 + i * .84, .059, 1.04));
        picks.set(bottle.jar, { kind: 'bottle', value: item.label });
        picks.set(bottle.slot, { kind: 'slot', value: item.label });
        return bottle;
      });
    }
    probeOrder.forEach((value, i) => {
      const part = tips[i].part;
      if (part) picks.set(part, { kind: 'sensor', value });
    });
  }
  function update(data: BenchData, resize = false) {
    const previousStage = current?.state.stage;
    current = data;
    for (const [mesh, material] of originalMaterials) mesh.material = material;
    originalMaterials.clear();
    setupObjects(data);
    const { state: { stage, run, mistake }, reference } = data;
    const sensor = practiceSensor(data.state);
    if (mistake) {
      const value = mistake.value;
      const wrong = stage === 'sensor' ? tips[probeOrder.findIndex(name => name === value)]?.part : bottles.find(b => b.label === value)?.jar;
      wrong?.traverse(mesh => {
        if (!(mesh instanceof THREE.Mesh)) return;
        originalMaterials.set(mesh, mesh.material);
        mesh.material = errorMaterial;
      });
    }
    const ctx = map.image.getContext('2d');
    if (ctx && handset) paintPhone(ctx, handset);
    map.needsUpdate = true;
    const label = reference.active?.label;
    const selected = bottles.find(item => item.label === label);
    const attached = run?.liquid && ['attach', 'phone', 'return'].includes(stage);
    const held = ['phone', 'pickup'].includes(stage);
    const poseKey = [stage, signature, sensor, attached, label].join('|');
    if (lastPose === poseKey && !resize) { render(); return; }
    const first = !lastPose;
    lastPose = poseKey;
    cancelAnimationFrame(animation);
    const view = cameraPose(stage);
    if (first) { controls.target.copy(view.target); camera.position.copy(view.eye); controls.update(); }
    const fromEye = camera.position.clone(), fromTarget = controls.target.clone();
    const fromPhone = phone.position.clone(), fromRotation = phone.quaternion.clone();
    const moves = bottles.map(item => {
      const end = item.home.clone();
      if (selected === item && reference.liquid) {
        if (attached) end.copy(tips[probeOrder.indexOf(sensor)].point).y -= .43;
        else if (stage === 'sensor') end.y += .23;
      }
      const uncapped = selected === item && reference.liquid && (attached || stage === 'sensor');
      return { item, from: item.jar.position.clone(), end, uncapped };
    });
    const alreadyHeld = held && (previousStage === 'pickup' || previousStage === 'phone');
    const duration = reduced() || resize || alreadyHeld || first && stage === 'ready' ? 0 : stage === 'pickup' ? 1050 : 720;
    const began = performance.now();
    controls.enabled = false;
    function tick(now: number) {
      const raw = duration ? Math.min(1, Math.max(0, (now - began) / duration)) : 1;
      const u = smooth(raw);
      animating = raw < 1;
      controls.target.lerpVectors(fromTarget, view.target, u);
      camera.position.lerpVectors(fromEye, view.eye, u);
      camera.lookAt(controls.target);
      camera.updateMatrixWorld();
      phone.position.lerpVectors(fromPhone, held ? heldPosition() : phoneHome, u);
      if (held) phone.position.y += Math.sin(u * Math.PI) * .31;
      phone.quaternion.slerpQuaternions(fromRotation, held ? camera.quaternion : lying, u);
      for (const { item, from, end, uncapped } of moves) {
        item.jar.position.lerpVectors(from, end, u);
        if (item === selected && stage === 'attach') {
          item.jar.position.y = THREE.MathUtils.lerp(from.y, end.y, smooth(Math.max(0, (raw - .68) / .32)));
        } else if (item === selected && stage === 'putback') {
          item.jar.position.x = THREE.MathUtils.lerp(from.x, end.x, smooth(Math.max(0, (raw - .30) / .70)));
          item.jar.position.z = THREE.MathUtils.lerp(from.z, end.z, smooth(Math.max(0, (raw - .30) / .70)));
          item.jar.position.y = THREE.MathUtils.lerp(from.y, end.y, smooth(Math.min(1, raw / .30)));
        }
        item.cap.visible = !uncapped && (stage !== 'putback' || raw === 1);
      }
      render();
      if (raw < 1) animation = requestAnimationFrame(tick);
      else {
        controls.enabled = ['ready','done','bottle','sensor','return'].includes(stage);
        controls.update();
        if (isArrival(stage)) handlers.arrived(stage);
      }
    }
    tick(began);
  }
  function size() {
    const rect = host.getBoundingClientRect();
    width = rect.width; height = rect.height;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (current) update(current, true);
  }
  size();
  const observer = new ResizeObserver(entries => {
    if (entries.some(entry => entry.target === host)) size();
    else if (current?.state.stage === 'phone' && width < 700) update(current, true);
  });
  observer.observe(host);
  observer.observe(prompt);
  let pressed: [number, number] | undefined;
  const down = (e: PointerEvent) => { pressed = [e.clientX, e.clientY]; };
  function tap(e: PointerEvent) {
    if (!current || !pressed || Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) > 6) return;
    const rect = host.getBoundingClientRect();
    const pointer = new THREE.Vector2((e.clientX - rect.left) / width * 2 - 1, 1 - (e.clientY - rect.top) / height * 2);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(pointer, camera);
    const stage = current.state.stage;
    const subjects = stage === 'sensor' ? tips.map(t => t.part).filter(part => part !== undefined) : bottles.map(b => stage === 'return' ? b.slot : b.jar);
    let obj: THREE.Object3D | null = ray.intersectObjects<THREE.Object3D>(subjects, true)[0]?.object;
    while (obj) {
      const pick = picks.get(obj);
      if (pick) { handlers.pick(pick); return; }
      obj = obj.parent;
    }
  }
  renderer.domElement.addEventListener('pointerdown', down);
  renderer.domElement.addEventListener('pointerup', tap);
  renderer.domElement.addEventListener('webglcontextlost', handlers.lost);
  return { update, dispose() {
    cancelAnimationFrame(animation);
    observer.disconnect(); controls.dispose();
    renderer.domElement.removeEventListener('pointerdown', down);
    renderer.domElement.removeEventListener('pointerup', tap);
    renderer.domElement.removeEventListener('webglcontextlost', handlers.lost);
    for (const [mesh, material] of originalMaterials) mesh.material = material;
    errorMaterial.dispose();
    disposeGroup(scene); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
  } };
}
