import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createAssembly } from '../../../src/assembly/assembly';
import { createMarkings } from '../../../src/assembly/markings';

import type { CalibrationReference } from './references';

export const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const surface = (color: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: .54, ...extra });
export function texture(width: number, height: number, paint: (ctx: CanvasRenderingContext2D, width: number, height: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  paint(ctx, width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x, y, z);
  item.castShadow = item.receiveShadow = true;
  parent.add(item);
  return item;
}
const box = (g: THREE.Object3D, w: number, h: number, d: number, r: number, mat: THREE.Material, x: number, y: number, z: number) => mesh(g, new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
const cylinder = (g: THREE.Object3D, a: number, b: number, h: number, mat: THREE.Material, x: number, y: number, z: number, open = false) => mesh(g, new THREE.CylinderGeometry(a, b, h, 48, 1, open), mat, x, y, z);
function ring(g: THREE.Object3D, radius: number, gauge: number, mat: THREE.Material, x: number, y: number, z: number) {
  const object = mesh(g, new THREE.TorusGeometry(radius, gauge, 8, 64), mat, x, y, z);
  object.rotation.x = Math.PI / 2;
  return object;
}

export function makeBench(scene: THREE.Scene) {
  const floor = mesh(scene, new THREE.PlaneGeometry(180, 180), surface('#deddd1'), 0, -.37, 0);
  floor.rotation.x = -Math.PI / 2;
  box(scene, 9.4, .27, 5.9, .10, surface('#ae8863'), 0, -.20, .10);
  box(scene, 9.36, .07, 5.86, .035, surface('#d3b695'), 0, -.052, .10);
  box(scene, 8.57, .036, 5.16, .017, surface('#536e65'), 0, -.012, .10);
  const weave = texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#5d7b70'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i <= 16; i++) {
      ctx.strokeStyle = i % 4 ? '#668176' : '#83988a'; ctx.lineWidth = i % 4 ? .8 : 1.7;
      ctx.beginPath(); ctx.moveTo(i * 32, 0); ctx.lineTo(i * 32, h);
      ctx.moveTo(0, i * 32); ctx.lineTo(w, i * 32); ctx.stroke();
    }
  });
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(3.3, 2);
  mesh(scene, new THREE.PlaneGeometry(8.52, 5.11), surface('#ffffff', { map: weave }), 0, .01, .1).rotation.x = -Math.PI / 2;
  const insulator = surface('#364e47');
  const alloy = surface('#bdc5b7', { metalness: .38 });
  for (const x of [-2.42, .34]) {
    box(scene, .30, .12, 1.86, .05, insulator, x, .085, -.75);
    box(scene, .16, .71, 1.66, .04, alloy, x, .47, -.75);
  }
  const { root: unit, interior, base, lid } = createAssembly(createMarkings());
  interior.visible = false;
  for (const body of [base, lid]) {
    for (const child of body.children) {
      if (!(child instanceof THREE.Mesh) || child.material.transparent) continue;
      child.geometry.computeBoundingBox();
      if (child.geometry.boundingBox.getSize(vec(0,0,0)).length() > 2.5) child.castShadow = true;
    }
  }
  unit.scale.setScalar(.88);
  unit.position.set(-1.04, 1.72, -.75);
  scene.add(unit);
  unit.updateMatrixWorld(true);
  const tips = [];
  for (const [index, [x, length]] of [[-.92,.78],[-.39,.34],[.27,.73],[.89,.60]].entries()) {
    let part: THREE.Group | undefined;
    unit.traverse(node => { if (node.userData.part === 'underside-probe-' + (index + 1) && node instanceof THREE.Group) part = node; });
    const point = unit.localToWorld(vec(x, -.14 - length, .51 + index * .045));
    tips.push({ part, point });
  }
  return tips;
}

export function makePhone(scene: THREE.Scene) {
  const phone = new THREE.Group();
  scene.add(phone);
  function shell(w: number, h: number, r: number, depth: number, z: number, material: THREE.Material) {
    const x = w / 2, y = h / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-x + r, -y); shape.lineTo(x - r, -y);
    shape.quadraticCurveTo(x, -y, x, -y + r); shape.lineTo(x, y - r);
    shape.quadraticCurveTo(x, y, x - r, y); shape.lineTo(-x + r, y);
    shape.quadraticCurveTo(-x, y, -x, y - r); shape.lineTo(-x, -y + r);
    shape.quadraticCurveTo(-x, -y, -x + r, -y);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelSegments: 2, bevelThickness: .006, bevelSize: .006, curveSegments: 8 });
    return mesh(phone, geometry, material, 0, 0, z);
  }
  shell(.97, 1.90, .12, .084, -.05, surface('#718185', { metalness: .57, roughness: .31 }));
  shell(.955, 1.885, .116, .02, .038, surface('#141d21'));
  const map = texture(320, 640, ctx => { ctx.fillStyle = '#eef7f0'; ctx.fillRect(0, 0, 320, 640); });
  const display = mesh(phone, new THREE.PlaneGeometry(.89, 1.76), new THREE.MeshBasicMaterial({ map, toneMapped: false }), 0, 0, .07);
  box(phone, .023, .23, .047, .01, surface('#697a7c'), .492, .33, 0);
  return { phone, map, display };
}

export function makeBottle(scene: THREE.Scene, item: CalibrationReference['bottles'][number], home: THREE.Vector3) {
  const jar = new THREE.Group();
  jar.position.copy(home);
  scene.add(jar);
  const polymer = surface('#f4f2e5');
  cylinder(jar, .224, .225, .49, polymer, 0, .25, 0);
  cylinder(jar, .152, .224, .095, polymer, 0, .54, 0, true);
  cylinder(jar, .154, .15, .07, polymer, 0, .615, 0, true);
  ring(jar, .15, .012, polymer, 0, .655, 0);
  cylinder(jar, .147, .147, .015, surface(item.color), 0, .585, 0);
  const label = texture(768, 256, (ctx, w, h) => {
    ctx.fillStyle = '#fffdf3'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = item.color; ctx.fillRect(0, 0, w, 25); ctx.fillRect(0, h - 15, w, 15);
    ctx.textAlign = 'center';
    for (const x of [192, 576]) {
      ctx.fillStyle = '#46544e'; ctx.font = '600 27px Arial'; ctx.fillText('WAITS', x, 85);
      ctx.fillStyle = '#18241f'; ctx.font = 'bold 60px Arial'; ctx.fillText(item.label, x, 167, 335);
    }
  });
  const band = cylinder(jar, .227, .227, .34, surface('#ffffff', { map: label }), 0, .29, 0, true);
  band.rotation.y = -Math.PI / 2 + .16;
  const cap = new THREE.Group();
  jar.add(cap);
  const capMat = surface(item.color);
  cylinder(cap, .17, .17, .10, capMat, 0, .68, 0);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    cylinder(cap, .008, .008, .085, capMat, .169 * Math.sin(a), .68, .169 * Math.cos(a));
  }
  const slot = cylinder(scene, .34, .34, .035, surface('#415b53'), home.x, .035, home.z);
  ring(slot, .269, .009, surface('#cfddd0'), 0, .022, 0);
  return { jar, cap, slot, home, label: item.label };
}

export function disposeGroup(group: THREE.Object3D) {
  const resources = new Set<THREE.Material | THREE.Texture | THREE.BufferGeometry>();
  group.traverse(obj => {
    if (!(obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points)) return;
    resources.add(obj.geometry);
    const materials: THREE.Material[] = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of materials) {
      resources.add(mat);
      for (const value of Object.values(mat)) if (value instanceof THREE.Texture) resources.add(value);
    }
  });
  resources.forEach(item => item.dispose());
}
