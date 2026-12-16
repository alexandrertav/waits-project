import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function mountPartPreview(host: HTMLElement, model: THREE.Group, label: string) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    return;
  }

  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'region');
  canvas.setAttribute('aria-label', label);
  host.append(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  const bounds = new THREE.Box3().setFromObject(model);
  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.target.copy(sphere.center);
  camera.position.copy(sphere.center).add(new THREE.Vector3(2.5, 3.8, 4.2));
  controls.update();

  const light = new THREE.DirectionalLight(0xfff3de, 2.5);
  light.position.set(-3, 6, 4);
  scene.add(model, light, new THREE.HemisphereLight(0xecf8ff, 0xa9a38b, 2.15));

  function render() {
    renderer.render(scene, camera);
  }

  function resize() {
    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;
    const aspect = width / height;
    const vertical = sphere.radius * 1.08 * Math.max(1, 1 / aspect);
    Object.assign(camera, { left: -vertical * aspect, right: vertical * aspect, top: vertical, bottom: -vertical });
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }

  function rotate(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const step = Math.PI / 10;
    if (event.key === 'ArrowLeft') controls.rotateLeft(step);
    else if (event.key === 'ArrowRight') controls.rotateLeft(-step);
    else if (event.key === 'ArrowUp') controls.rotateUp(step);
    else if (event.key === 'ArrowDown') controls.rotateUp(-step);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  canvas.addEventListener('keydown', rotate);
  controls.addEventListener('change', render);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  return () => {
    observer.disconnect();
    controls.dispose();
    canvas.removeEventListener('keydown', rotate);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
