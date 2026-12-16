import { lightStage } from '../../src/graphics/stage-light';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createAssembly, openAngle } from '../../src/assembly/assembly';
import { createMarkings } from '../../src/assembly/markings';
import { benchIds, catalog, collectMeshes, isInstalledPartId, enclosureShellIds, separateParts } from './workbench-models';
import { mountPartPreview } from './part-preview';
import type { InstalledPartId } from '../../src/catalog/component-catalog';
import type { PartAnchor, Point, StageArguments } from './stage-types';

type Action = InstalledPartId | 'toggle-lid';
type View = { position: THREE.Vector3; target: THREE.Vector3 };

const workbenchView = new THREE.Vector3(2.3, 10, 10);

function easedProgress(now: number, start: number, duration: number) {
  const t = THREE.MathUtils.clamp((now - start) / duration, 0, 1);
  return t * t * (3 - 2 * t);
}

export function startStage(host: HTMLElement, ...args: StageArguments) {
  const [mode, detailId, label, listeners, inspectionView] = args;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    return null;
  }
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', label);
  canvas.setAttribute('role', 'region');
  host.append(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 65);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.65;
  controls.maxZoom = 4.5;
  controls.minPolarAngle = 0.16;
  controls.maxPolarAngle = Math.PI * 0.77;

  const { light } = lightStage(renderer, scene);

  const assembly = createAssembly(createMarkings());
  const inspectionTarget = inspectionView && assembly[inspectionView.part];
  const ids: InstalledPartId[] = mode === 'bench' ? benchIds : detailId ? [detailId] : [];
  const models = ids.length ? separateParts(assembly, ids) : [];
  const modelRoot = mode === 'assembly' ? assembly.root : new THREE.Group();
  const pads: THREE.Mesh[] = [];
  models.forEach((model, index) => {
    const id = ids[index];
    model.scale.multiplyScalar(mode === 'detail' ? 4 : ['solar-panel', 'enclosure-base'].includes(id) ? 2.25 : 1.45);
    modelRoot.add(model);
    const pad = new THREE.Mesh(
      new THREE.CircleGeometry(mode === 'detail' ? 2.55 : 1.24, 48),
      new THREE.MeshStandardMaterial({ color: 0xe1ebe8, roughness: 1 }),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.receiveShadow = true;
    pads.push(pad);
    scene.add(pad);
  });
  scene.add(modelRoot);
  const { meshes, groups } = collectMeshes(modelRoot);
  for (const mesh of meshes) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  assembly.highlight.visible = false;
  const floorY = mode === 'assembly' ? -0.96 : -0.035;
  const grid = new THREE.GridHelper(80, 160, 0x9dafad, 0x9dafad);
  grid.material.transparent = true;
  grid.material.opacity = 0.24;
  grid.position.y = floorY;
  scene.add(grid);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(85, 85), new THREE.ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = floorY - 0.008;
  floor.receiveShadow = true;
  scene.add(floor);

  const normalMaterials = new Map<THREE.Mesh, THREE.MeshStandardMaterial>();
  const tintedMaterials = new Map<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 1;
  let height = 1;
  let selection: InstalledPartId | null = null;
  let workbenchFocused = false;
  let hover: Action | null = null;
  let lidOpen = false;
  let hingeAngle = 0;
  let hingeMotion: { start: number; from: number; to: number; duration: number } | undefined;
  let cameraMotion: { start: number; from: View & { zoom: number }; to: View } | undefined;
  let frame = 0;
  let press: (Point & { action: Action; id: number }) | null = null;
  let clickAction: Action | null = null;
  let touchCount = 0;
  let position: Point | null = null;

  function paint(now: number) {
    frame = 0;
    if (hingeMotion) {
      const t = easedProgress(now, hingeMotion.start, hingeMotion.duration);
      hingeAngle = THREE.MathUtils.lerp(hingeMotion.from, hingeMotion.to, t);
      assembly.setLidAngle(hingeAngle);
      if (!inspectionView) fitCamera();
      if (t === 1) {
        hingeMotion = undefined;
        listeners.lidChange(lidOpen, false, false);
      }
    }
    if (cameraMotion) {
      const t = easedProgress(now, cameraMotion.start, 670);
      camera.position.lerpVectors(cameraMotion.from.position, cameraMotion.to.position, t);
      controls.target.lerpVectors(cameraMotion.from.target, cameraMotion.to.target, t);
      camera.zoom = THREE.MathUtils.lerp(cameraMotion.from.zoom, 1, t);
      camera.updateProjectionMatrix();
      controls.update();
      if (t === 1) cameraMotion = undefined;
    }
    for (const [mesh, material] of normalMaterials) mesh.material = material;
    normalMaterials.clear();
    for (const id of new Set([selection, hover])) {
      if (!id || id === 'toggle-lid') continue;
      for (const mesh of groups.get(id) ?? []) {
        const material = mesh.material;
        if (!(material instanceof THREE.MeshStandardMaterial)) continue;
        let tint = tintedMaterials.get(material);
        if (!tint) {
          tint = material.clone();
          tint.emissive.setHex(0x09896c);
          tint.emissiveIntensity = 0.48;
          tintedMaterials.set(material, tint);
        }
        normalMaterials.set(mesh, material);
        mesh.material = tint;
      }
    }
    if (mode === 'assembly') {
      const elevation = (camera.position.y - controls.target.y) / camera.position.distanceTo(controls.target);
      grid.material.opacity = 0.24 * THREE.MathUtils.smoothstep(elevation, 0.10, 0.40);
    }
    renderer.render(scene, camera);
    if (inspectionTarget) {
      listeners.project({ anchor: projectCallout(inspectionTarget), width, height });
    } else {
      const anchor = selection && project(selection);
      listeners.project({
        width, height,
        anchor,
        assemblyBounds: anchor && mode === 'assembly' ? projectBounds([new THREE.Box3().setFromObject(assembly.base)]) : null,
        hover: hover && position && { id: hover, ...position },
      });
    }
    if (hingeMotion || cameraMotion) redraw();
  }

  function redraw() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function hitAt(x: number, y: number) {
    camera.updateMatrixWorld();
    pointer.set(x / width * 2 - 1, 1 - y / height * 2);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(meshes, false)[0]?.object;
  }

  function project(id: InstalledPartId): PartAnchor | undefined {
    const members = groups.get(id) ?? [];
    // Try the larger surfaces first, then look for a surface still visible from the camera.
    const surfaces = members.map(mesh => new THREE.Box3().setFromObject(mesh))
      .map(box => ({ box, size: box.getSize(new THREE.Vector3()).length() }))
      .sort((a, b) => b.size - a.size);
    for (const { box } of surfaces.slice(0, 10)) {
      const point = screenPoint(box.getCenter(new THREE.Vector3()), 12);
      if (point && hitAt(point.x, point.y)?.userData.pick === id) {
        return { ...point, ...projectBounds(surfaces.map(surface => surface.box)) };
      }
    }
  }

  function projectCallout(target: THREE.Object3D) {
    const callout: unknown = target.userData.callout;
    if (!(callout instanceof THREE.Vector3)) return null;
    const point = screenPoint(target.localToWorld(callout.clone()), 8);
    if (!point) return null;
    const surface = hitAt(point.x, point.y);
    return surface === target || surface?.parent === target ? point : null;
  }

  function screenPoint(worldPoint: THREE.Vector3, clearance: number) {
    const point = worldPoint.project(camera);
    const x = (point.x + 1) * width / 2;
    const y = (1 - point.y) * height / 2;
    if (point.z < -1 || point.z > 1 || x < clearance || x > width - clearance || y < clearance || y > height - clearance) return null;
    return { x, y };
  }

  function projectBounds(boxes: THREE.Box3[]) {
    const box = new THREE.Box3();
    for (const part of boxes) box.union(part);
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          const point = new THREE.Vector3(x, y, z).project(camera);
          const sx = (point.x + 1) * width / 2;
          const sy = (1 - point.y) * height / 2;
          left = Math.min(left, sx);
          right = Math.max(right, sx);
          top = Math.min(top, sy);
          bottom = Math.max(bottom, sy);
        }
      }
    }
    return { left, right, top, bottom };
  }

  function defaultView() {
    if (inspectionView) {
      const target = new THREE.Vector3(...inspectionView.target);
      return { target, position: target.clone().add(new THREE.Vector3(...inspectionView.offset)) };
    }
    const target = new THREE.Vector3(0, mode === 'assembly' ? lidOpen ? 1.7 : 0.4 : 0, 0);
    const offset = mode === 'assembly'
      ? new THREE.Vector3(...(lidOpen ? [3.2, 7.6, 8.7] : [6.5, 5.1, 8.4]))
      : workbenchView;
    return { target, position: target.clone().add(offset) };
  }

  function reset() {
    cameraMotion = undefined;
    if (mode === 'bench' && workbenchFocused) {
      workbenchFocused = false;
      fitCamera();
    }
    const view = defaultView();
    camera.zoom = inspectionView?.zoom ?? 1;
    controls.target.copy(view.target);
    camera.position.copy(view.position);
    camera.updateProjectionMatrix();
    controls.update();
    redraw();
  }

  function resize() {
    width = host.clientWidth || 1;
    height = host.clientHeight || 1;
    const aspect = width / height;
    const portrait = aspect < 0.9;
    const columns = portrait ? 2 : 4;
    const rows = Math.ceil(models.length / columns);
    if (mode === 'bench') {
      const focused = selection && models[ids.indexOf(selection)];
      const oldPosition = focused?.position.clone();
      models.forEach((model, index) => {
        model.position.set((index % columns - (columns - 1) / 2) * 2.85, 0.02, (Math.floor(index / columns) - (rows - 1) / 2) * 2.65);
        pads[index].position.set(model.position.x, -0.015, model.position.z);
      });
      if (focused && oldPosition) {
        const delta = focused.position.clone().sub(oldPosition);
        controls.target.add(delta);
        camera.position.add(delta);
        controls.update();
      }
    }
    fitCamera();
    renderer.setSize(width, height, false);
    redraw();
  }

  function fitCamera() {
    const aspect = width / height;
    if (inspectionView) {
      const frame = inspectionView.frame.getBoundingClientRect();
      const stage = host.getBoundingClientRect();
      const vertical = height * Math.max(3.05 / Math.max(1, frame.height), 2.95 / Math.max(1, frame.width));
      Object.assign(camera, { left: -vertical * aspect, right: vertical * aspect, top: vertical, bottom: -vertical });
      const offsetX = stage.left + (width - frame.width) / 2 - frame.left;
      const offsetY = stage.top + (height - frame.height) / 2 - frame.top;
      camera.setViewOffset(width, height, offsetX, offsetY, width, height);
      return;
    }
    const portrait = aspect < 0.9;
    // The expanded phone toolbar sits above the bench. Keep the same view with either rail state.
    const topClearance = mode === 'bench' && portrait ? 40 : 0;
    const vertical = mode === 'bench'
      ? fitWorkbench(portrait, aspect, topClearance)
      : Math.max(3.6 + 0.85 * hingeAngle / openAngle, (portrait ? 3.05 : 3.5) / aspect);
    Object.assign(camera, { left: -vertical * aspect, right: vertical * aspect, top: vertical, bottom: -vertical });
    if (topClearance && !workbenchFocused) camera.setViewOffset(width, height, 0, -topClearance, width, height);
    else camera.clearViewOffset();
  }

  function fitWorkbench(portrait: boolean, aspect: number, topClearance: number) {
    // Use the default angle even when the learner has orbited or focused the camera.
    const worldToOverview = new THREE.Matrix4().lookAt(workbenchView, new THREE.Vector3(), camera.up).invert();
    const bounds = new THREE.Box3();
    const modelBounds = new THREE.Box3();
    modelRoot.updateMatrixWorld(true);
    for (const model of models) {
      bounds.union(modelBounds.setFromObject(model).applyMatrix4(worldToOverview));
    }
    const margin = 18;
    const horizontal = Math.max(-bounds.min.x, bounds.max.x) * width / Math.max(1, width - 2 * margin);
    const vertical = Math.max(-bounds.min.y, bounds.max.y) * height / Math.max(1, height - 2 * (margin + topClearance));
    return Math.max(portrait ? 6.45 : 4.95, vertical, horizontal / aspect);
  }

  function locate(id: InstalledPartId) {
    if (mode === 'assembly') {
      const part = catalog.get(id);
      if (part?.view === 'underside') {
        viewProbes();
        return;
      }
      if (part?.interior && !lidOpen) setLid(true, false);
      reset();
      if (part?.view === 'rear') {
        camera.position.z = -camera.position.z;
        controls.update();
      }
      return;
    }
    if (mode === 'bench') {
      const model = models[ids.indexOf(id)];
      if (!model) return;
      workbenchFocused = true;
      camera.clearViewOffset();
      const target = model.position.clone();
      camera.position.copy(target).add(workbenchView);
      controls.target.copy(target);
      camera.zoom = 1.8;
      camera.updateProjectionMatrix();
      controls.update();
      redraw();
    }
  }

  function viewProbes() {
    cameraMotion = undefined;
    controls.target.set(0, -0.2, 0.6);
    camera.position.set(0, 0.55, 9.7);
    camera.zoom = 1.23;
    camera.updateProjectionMatrix();
    controls.update();
    redraw();
  }

  function setLid(open: boolean, animate = true) {
    lidOpen = open;
    const clearSelection = !open && Boolean(selection && catalog.get(selection)?.interior);
    if (clearSelection) selection = null;
    const moving = animate && !reducedMotion.matches;
    listeners.lidChange(open, clearSelection, moving);
    clearHover();
    const targetAngle = open ? openAngle : 0;
    if (moving) {
      const start = performance.now();
      hingeMotion = { start, from: hingeAngle, to: targetAngle, duration: 780 };
      cameraMotion = {
        start,
        from: { position: camera.position.clone(), target: controls.target.clone(), zoom: camera.zoom },
        to: defaultView(),
      };
    } else {
      hingeMotion = undefined;
      hingeAngle = targetAngle;
      assembly.setLidAngle(hingeAngle);
      fitCamera();
      reset();
    }
    redraw();
  }

  function demonstrateLid(restart: boolean) {
    if (restart) {
      hingeAngle = 0;
      assembly.setLidAngle(0);
    }
    lidOpen = true;
    hingeMotion = {
      start: performance.now(), from: hingeAngle, to: openAngle,
      duration: Math.max(1, 4500 * (1 - hingeAngle / openAngle)),
    };
    redraw();
  }

  function pauseLid() {
    hingeMotion = undefined;
  }

  function zoom(factor: number) {
    cameraMotion = undefined;
    clearHover();
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
    camera.updateProjectionMatrix();
  }

  function orbit(horizontal: number, vertical = 0) {
    cameraMotion = undefined;
    clearHover();
    const offset = camera.position.clone().sub(controls.target);
    const sphere = new THREE.Spherical().setFromVector3(offset);
    sphere.theta += horizontal;
    sphere.phi = THREE.MathUtils.clamp(sphere.phi + vertical, controls.minPolarAngle, controls.maxPolarAngle);
    camera.position.copy(controls.target).add(offset.setFromSpherical(sphere));
    controls.update();
  }

  function point(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function clearHover() {
    hover = null;
    canvas.style.cursor = 'grab';
    redraw();
  }

  function modelAction({ x, y }: Point): Action | undefined {
    if (inspectionView || mode === 'detail' || hingeMotion) return;
    const hit = hitAt(x, y);
    if (!hit) return;
    const pick: unknown = hit.userData.pick;
    const id = isInstalledPartId(pick) ? pick : undefined;
    if (mode === 'assembly' && (id === 'enclosure-lid' || (!lidOpen && (!id || catalog.get(id)?.view !== 'underside')))) return 'toggle-lid';
    if (id && (mode !== 'assembly' || !enclosureShellIds.includes(id))) return id;
  }

  function pointerDown(event: PointerEvent) {
    clickAction = null;
    if (event.pointerType === 'touch') touchCount++;
    const start = point(event);
    const action = touchCount > 1 || event.button !== 0 ? null : modelAction(start);
    press = action ? { ...start, action, id: event.pointerId } : null;
    clearHover();
  }

  function pointerMove(event: PointerEvent) {
    const next = point(event);
    if (press && Math.hypot(next.x - press.x, next.y - press.y) > 7) press = null;
    if (inspectionView || event.buttons || event.pointerType === 'touch' || mode === 'detail') return;
    position = next;
    hover = modelAction(next) ?? null;
    canvas.style.cursor = hover ? 'pointer' : 'grab';
    redraw();
  }

  function pointerUp(event: PointerEvent) {
    if (event.pointerType === 'touch') touchCount = Math.max(0, touchCount - 1);
    if (press?.id !== event.pointerId) return;
    const started = press;
    press = null;
    const end = point(event);
    if (Math.hypot(end.x - started.x, end.y - started.y) > 7 || modelAction(end) !== started.action) return;
    clickAction = started.action;
  }

  function click(event: MouseEvent) {
    // Wait for the browser click before mounting controls beneath a touch point.
    const action = clickAction;
    clickAction = null;
    if (event.detail === 0) return;
    if (action === 'toggle-lid') setLid(!lidOpen);
    else if (action) listeners.select(action, canvas);
  }

  function keydown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const moves: Partial<Record<string, [number, number?]>> = { ArrowLeft: [0.24], ArrowRight: [-0.24], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] };
    const move = moves[event.key];
    if (!inspectionView && mode === 'assembly' && (event.key === 'Enter' || event.key === ' ')) {
      if (!event.repeat && !hingeMotion) setLid(!lidOpen);
    } else if (move) orbit(...move);
    else if (event.key === '+' || event.key === '=') zoom(1.2);
    else if (event.key === '-') zoom(1 / 1.2);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  const events = new AbortController();
  const options = { signal: events.signal };
  canvas.addEventListener('pointerdown', pointerDown, options);
  canvas.addEventListener('pointermove', pointerMove, options);
  canvas.addEventListener('pointerup', pointerUp, options);
  canvas.addEventListener('click', click, options);
  canvas.addEventListener('pointerleave', clearHover, options);
  canvas.addEventListener('pointercancel', event => {
    if (event.pointerType === 'touch') touchCount = Math.max(0, touchCount - 1);
    press = null;
    clickAction = null;
    clearHover();
  }, options);
  canvas.addEventListener('keydown', keydown, options);
  controls.addEventListener('start', () => {
    cameraMotion = undefined;
    clearHover();
  });
  controls.addEventListener('change', redraw);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  if (inspectionView) observer.observe(inspectionView.frame);
  resize();
  reset();

  return {
    reset, locate, zoom, orbit, setLid, demonstrateLid, pauseLid, viewProbes,
    preview(host: HTMLElement, id: InstalledPartId, label: string) {
      const [model] = separateParts(assembly, [id], normalMaterials);
      return mountPartPreview(host, model, label);
    },
    select(id: InstalledPartId | null) { selection = id; redraw(); },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      events.abort();
      const resources = new Set<THREE.Material | THREE.BufferGeometry | THREE.Texture>(tintedMaterials.values());
      for (const root of [scene, assembly.root]) root.traverse(object => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) return;
        resources.add(object.geometry);
        const material: THREE.Material | THREE.Material[] = object instanceof THREE.Mesh
          ? normalMaterials.get(object) ?? object.material : object.material;
        for (const surface of Array.isArray(material) ? material : [material]) {
          resources.add(surface);
          if (surface instanceof THREE.MeshStandardMaterial) {
            if (surface.map) resources.add(surface.map);
            if (surface.bumpMap) resources.add(surface.bumpMap);
          }
        }
      });
      for (const resource of resources) resource?.dispose();
      light.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
