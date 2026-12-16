import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { photographedCircuits } from '../catalog/sensor-components.ts';
import { undersideProbes } from '../catalog/underside-probes.ts';

import type { createMarkings } from './markings';
import type { InstalledPartId } from '../catalog/component-catalog';

type XYZ = THREE.Vector3Tuple;
export type Assembly = ReturnType<typeof createAssembly>;

// Original geometry. One world unit represents 100 mm. +Z points toward the handle.
export const openAngle = THREE.MathUtils.degToRad(108);

export function createAssembly(markings?: ReturnType<typeof createMarkings>) {
  const root = new THREE.Group();
  const base = new THREE.Group();
  const hinge = new THREE.Group();
  const lid = new THREE.Group();
  const latches: THREE.Group[] = [];
  root.add(base, hinge);
  // Offset the barrel behind the rear flange so the lid clears the fixed knuckles.
  const hingeY = 1.13;
  const hingeZ = -1.84;
  let hingePin;
  hinge.position.set(0, hingeY, hingeZ);
  lid.position.copy(hinge.position).negate();
  hinge.add(lid);
  base.name = 'Enclosure base';
  hinge.name = 'Rear lid hinge';
  lid.name = 'Enclosure lid';

  const material = (color: THREE.ColorRepresentation, extra?: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ color, roughness: 0.63, ...extra });
  const grain = new Uint8Array(64 * 64);
  let seed = 61;
  for (let i = 0; i < grain.length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    grain[i] = 90 + (seed >>> 26);
  }
  const texture = new THREE.DataTexture(grain, 64, 64, THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 5);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  const moldedPlastic = { roughness: 0.44, bumpMap: texture, bumpScale: 0.016 };
  const yellow = material(0xe6a615, moldedPlastic);
  const edge = material(0xcf9013, moldedPlastic);
  const rubber = material(0x171a1a, { roughness: 0.86 });
  const metal = material(0xb2bcc1, { metalness: 0.37, roughness: 0.4 });
  const chip = material(0x282c2c);
  const white = material(0xf4f2e6);
  const red = material(0xb62d3c);
  const darkRed = material(0x9c2223);
  const blue = material(0x1e61b5);
  const panel = material(0x13243d, { roughness: 0.29 });
  const cells = [0x1b3050, 0x21385f, 0x1d334d].map(color => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.48, specularIntensity: 0.23,
  }));
  const acrylic = material(0x91a3ae, { transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.24 });
  const acrylicEdge = new THREE.LineBasicMaterial({ color: 0x737b84, transparent: true, opacity: 0.62 });

  function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, surface: THREE.Material, x: number, y: number, z: number) {
    const object = new THREE.Mesh(geometry, surface);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function box(parent: THREE.Object3D, surface: THREE.Material, size: XYZ, position: XYZ, radius = 0) {
    const geometry = radius ? new RoundedBoxGeometry(...size, 2, radius) : new THREE.BoxGeometry(...size);
    return mesh(parent, geometry, surface, ...position);
  }

  function cylinder(parent: THREE.Object3D, surface: THREE.Material, radius: number, length: number, position: XYZ, axis: 'x' | 'y' | 'z' = 'y') {
    const object = mesh(parent, new THREE.CylinderGeometry(radius, radius, length, 20), surface, ...position);
    if (axis === 'x') object.rotation.z = Math.PI / 2;
    if (axis === 'z') object.rotation.x = Math.PI / 2;
    return object;
  }

  function decal(parent: THREE.Object3D, surface: THREE.Material | undefined, size: [number, number], position: XYZ, facing: 'front' | 'top' | 'left' = 'front') {
    if (!surface) return;
    const mark = mesh(parent, new THREE.PlaneGeometry(...size), surface, ...position);
    if (facing === 'top') mark.rotation.x = -Math.PI / 2;
    if (facing === 'left') mark.rotation.y = -Math.PI / 2;
    return mark;
  }

  function roundedOutline<T extends THREE.Path>(path: T, width: number, depth: number, corner: number) {
    const x = width / 2;
    const z = depth / 2;
    path.moveTo(-x + corner, -z);
    path.lineTo(x - corner, -z);
    path.quadraticCurveTo(x, -z, x, -z + corner);
    path.lineTo(x, z - corner);
    path.quadraticCurveTo(x, z, x - corner, z);
    path.lineTo(-x + corner, z);
    path.quadraticCurveTo(-x, z, -x, z - corner);
    path.lineTo(-x, -z + corner);
    path.quadraticCurveTo(-x, -z, -x + corner, -z);
    return path;
  }

  function rim(parent: THREE.Object3D, surface: THREE.Material, width: number, depth: number, thickness: number, top: number, height: number, bottomScale = 1, topScale = 1, bevel = height > 0.3 ? 0.036 : 0.008) {
    const outline = roundedOutline(new THREE.Shape(), width, depth, 0.22);
    outline.holes.push(roundedOutline(new THREE.Path(), width - 2 * thickness, depth - 2 * thickness, 0.15));
    const shape = new THREE.ExtrudeGeometry(outline, {
      depth: height, bevelEnabled: true, bevelThickness: bevel,
      bevelSize: bevel, bevelSegments: 3, curveSegments: 12,
    });
    if (bottomScale !== 1 || topScale !== 1) {
      const points = shape.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const scale = THREE.MathUtils.lerp(topScale, bottomScale, THREE.MathUtils.clamp(points.getZ(i) / height, 0, 1));
        points.setXY(i, points.getX(i) * scale, points.getY(i) * scale);
        shape.attributes.uv.setXY(i, points.getX(i) / width, points.getZ(i) / height + points.getY(i) / depth);
      }
      shape.computeVertexNormals();
    }
    const object = mesh(parent, shape, surface, 0, top, 0);
    object.rotation.x = Math.PI / 2;
    return object;
  }

  function wire(parent: THREE.Object3D, surface: THREE.Material, points: XYZ[], radius = 0.022) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    return mesh(parent, new THREE.TubeGeometry(curve, 24, radius, 6, false), surface, 0, 0, 0);
  }

  box(base, yellow, [3.99, 0.27, 3.13], [0, 0.050, 0], 0.135);
  rim(base, yellow, 4.18, 3.3, 0.15, 1.05, 0.90, 0.942);
  const baseFlange = rim(base, yellow, 4.41, 3.34, 0.31, 1.083, 0.105, 0.966, 1, 0.013);
  baseFlange.name = 'Lower enclosure flange';
  rim(base, rubber, 4.34, 3.30, 0.16, 1.125, 0.04);
  const lidTop = 1.715;
  const frontMountZ = 1.50;
  box(lid, yellow, [4.01, 0.25, 3.13], [0, lidTop - 0.125, 0], 0.12);
  rim(lid, yellow, 4.18, 3.28, 0.15, 1.59, 0.41, 1, 0.953);
  const lidFlange = rim(lid, yellow, 4.48, 3.34, 0.32, 1.269, 0.125, 0.985, 1, 0.014);
  lidFlange.name = 'Upper enclosure flange';
  rim(lid, rubber, 4.06, 3.16, 0.034, 1.157, 0.030);
  const sideSticker = decal(base, markings?.network, [1.47, 0.54], [-2.063, 0.55, 0.02], 'left');
  sideSticker?.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), 0.133);

  // Molded ribs bridge the step from the lid wall down to the side flange.
  for (const side of [-1, 1]) {
    const profile = new THREE.Shape();
    profile.moveTo(side * 2.041, 1.406);
    profile.quadraticCurveTo(side * 2.081, 1.430, side * 2.111, 1.383);
    profile.quadraticCurveTo(side * 2.152, 1.291, side * 2.207, 1.267);
    profile.lineTo(side * 2.206, 1.238);
    profile.lineTo(side * 2.035, 1.237);
    profile.closePath();
    const geometry = new THREE.ExtrudeGeometry(profile, {
      depth: 0.075, bevelEnabled: true, bevelThickness: 0.007,
      bevelSize: 0.007, bevelSegments: 2, curveSegments: 8,
    });
    for (const z of [-1.24, -0.64, 0.01, 0.65, 1.19]) {
      mesh(lid, geometry, yellow, 0, 0, z - 0.0375);
    }
  }
  for (const x of [-1.31, -0.96, -0.78, 0.78, 0.96, 1.31]) {
    const rib = box(base, yellow, [0.105, 0.69, 0.13], [x, 0.61, 1.599], 0.052);
    rib.rotation.x = 0.07;
  }
  box(base, yellow, [1.18, 0.21, 0.09], [0, 0.86, 1.64], 0.024);

  function supportPlate(side: number) {
    const shape = new THREE.Shape();
    shape.moveTo(-1.20, 0.12);
    shape.lineTo(1.15, 0.12);
    shape.lineTo(1.34, -0.10);
    shape.lineTo(1.39, -0.74);
    shape.quadraticCurveTo(1.40, -1.00, 1.22, -1.04);
    shape.lineTo(-0.88, -1.04);
    shape.quadraticCurveTo(-1.02, -1.04, -1.07, -0.87);
    shape.lineTo(-1.31, -0.27);
    shape.quadraticCurveTo(-1.35, -0.10, -1.20, 0.12);
    for (const [u, y] of Array.from({ length: 10 }, (_, i) => [-0.9 + i * 0.23, -0.91])) {
      const hole = new THREE.Path();
      hole.absarc(u, y, 0.029, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.048, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.007, bevelThickness: 0.006, curveSegments: 6 });
    const plate = mesh(base, geometry, acrylic, side * 1.57 - 0.024, 0, 0.06);
    plate.rotation.y = -Math.PI / 2;
    plate.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 28), acrylicEdge));
    for (const z of [-0.77, 0.87]) {
      cylinder(base, metal, 0.069, 0.09, [side * 1.58, -0.012, z], 'x');
      cylinder(base, rubber, 0.028, 0.112, [side * 1.58, -0.012, z], 'x');
    }
  }

  for (const side of [-1, 1]) {
    const x = side * 1.55;
    box(base, edge, [0.54, 0.30, 0.27], [x, 0.89, 1.69], 0.063);
    const latchPivot = new THREE.Group();
    latchPivot.position.set(x, 0.75, 1.84);
    base.add(latchPivot);
    latches.push(latchPivot);
    const latch = box(latchPivot, yellow, [0.44, 0.48, 0.19], [0, 0.21, -0.034], 0.067);
    latch.rotation.x = 0.24;
    for (const offset of [-0.143, 0.143]) {
      const guide = box(latchPivot, edge, [0.045, 0.35, 0.032], [offset, 0.22, 0.062], 0.014);
      guide.rotation.x = 0.24;
    }
    box(latchPivot, yellow, [0.51, 0.108, 0.25], [0, 0.004, 0.018], 0.047);
    box(lid, yellow, [0.49, 0.18, 0.22], [x, 1.30, 1.70], 0.055);
    box(base, edge, [0.25, 0.16, 0.24], [side * 1.96, 1.064, 1.64], 0.054);
    box(base, metal, [0.15, 0.10, 0.060], [side * 1.96, 1.084, 1.773], 0.013);
    const frontShoulder = box(lid, yellow, [0.36, 0.405, 0.35], [side * 2.03, lidTop - 0.2025, frontMountZ], 0.072);
    frontShoulder.name = 'Reinforced front panel mount';
    for (const z of [-1.37, 1.33]) {
      box(base, yellow, [0.16, 0.76, 0.24], [side * 2.00, 0.55, z], 0.072);
    }
    const hingeX = side * 1.25;
    for (const xOffset of [-0.18, 0.18]) {
      const knuckleX = hingeX + xOffset;
      box(base, edge, [0.20, 0.10, 0.26], [knuckleX, hingeY - 0.095, hingeZ + 0.11], 0.025).userData.part = 'rear-hinge';
      cylinder(base, edge, 0.105, 0.21, [knuckleX, hingeY, hingeZ], 'x').userData.part = 'rear-hinge';
    }
    box(lid, yellow, [0.125, 0.10, 0.26], [hingeX, hingeY + 0.09, hingeZ + 0.11], 0.022).userData.part = 'rear-hinge';
    cylinder(hinge, yellow, 0.11, 0.14, [hingeX, 0, 0], 'x').userData.part = 'rear-hinge';
    const pin = cylinder(base, metal, 0.032, 0.69, [hingeX, hingeY, hingeZ], 'x');
    pin.userData.part = 'rear-hinge';
    if (side > 0) {
      hingePin = pin;
      hingePin.userData.callout = new THREE.Vector3(0, -0.345, 0);
    }

    supportPlate(side);
    for (const offset of [-0.117, 0, 0.117]) {
      box(base, yellow, [0.105, 0.374, 0.236], [side * 0.82 + offset, 0.53, 1.70], 0.042);
    }
    cylinder(base, edge, 0.114, 0.41, [side * 0.82, 0.54, 1.81], 'x');
  }

  const handle = new THREE.Group();
  handle.name = 'Enclosure handle';
  base.add(handle);
  wire(handle, yellow, [[-0.85, 0.53, 1.83], [-0.80, 0.23, 1.91], [-0.54, 0.15, 2.00], [0, 0.15, 2.02], [0.54, 0.15, 2.00], [0.80, 0.23, 1.91], [0.85, 0.53, 1.83]], 0.112);
  const grip = box(handle, rubber, [1.09, 0.245, 0.255], [0, 0.151, 2.022], 0.118);
  handle.userData.callout = grip.position.clone();
  for (let i = -3; i <= 3; i++) {
    const radius = 0.122 - Math.abs(i) * 0.003;
    const gripRib = mesh(handle, new THREE.TorusGeometry(radius, 0.009, 6, 18), rubber, i * 0.13, 0.151, 2.022);
    gripRib.rotation.y = Math.PI / 2;
  }
  cylinder(base, edge, 0.171, 0.065, [0, 0.60, 1.614], 'z');
  cylinder(base, rubber, 0.144, 0.090, [0, 0.60, 1.668], 'z');
  cylinder(base, chip, 0.10, 0.042, [0, 0.60, 1.724], 'z');
  for (const radius of [0.085, 0.112]) {
    mesh(base, new THREE.TorusGeometry(radius, 0.009, 5, 24), rubber, 0, 0.60, 1.747);
  }

  const solarPanel = new THREE.Group();
  solarPanel.name = 'Solar panel';
  lid.add(solarPanel);
  solarPanel.position.z = 0.38;
  const frame = new THREE.Group();
  frame.name = 'Aluminum panel frame';
  solarPanel.add(frame);
  // The visible rail face is about 8% of the panel width in the front photo.
  const panelWidth = 4.40;
  const panelDepth = 3.00;
  const railHeight = 0.34;
  const railBottom = lidTop;
  const railTop = railBottom + railHeight;
  const railCenter = railBottom + railHeight / 2;
  const railWall = 0.077;
  const satinAluminum = material(0xb7c0c4, { metalness: 0.43, roughness: 0.36 });
  const strapMetal = material(0x929da3, { metalness: 0.48, roughness: 0.35 });
  for (const side of [-1, 1]) {
    const frontRear = side * (panelDepth - railWall) / 2;
    const leftRight = side * (panelWidth - railWall) / 2;
    box(frame, satinAluminum, [panelWidth, railHeight, railWall], [0, railCenter, frontRear], 0.012);
    box(frame, satinAluminum, [railWall, railHeight, panelDepth - 2 * railWall], [leftRight, railCenter, 0], 0.010);
    for (const y of [railBottom + 0.026, railTop - 0.020]) {
      box(frame, satinAluminum, [panelWidth - 2 * railWall, 0.031, 0.11], [0, y, frontRear - side * 0.044], 0.007);
      box(frame, satinAluminum, [0.11, 0.031, panelDepth - 0.21], [leftRight - side * 0.045, y, 0], 0.007);
    }
    for (const z of [-1.40, 1.40]) {
      for (const y of [railBottom + 0.083, railTop - 0.086]) cylinder(frame, chip, 0.024, 0.013, [side * 2.202, y, z], 'x');
    }
  }
  decal(frame, markings?.poalab, [1.49, 0.186], [0, railCenter, 1.502]);

  const brackets = new THREE.Group();
  brackets.name = 'Solar panel brackets';
  lid.add(brackets);
  const rearRailZ = solarPanel.position.z - panelDepth / 2;
  for (const side of [-1, 1]) {
    // The short front tabs tie the rails into the reinforced lid shoulders.
    const frontTab = new THREE.Shape();
    frontTab.moveTo(side * 2.257, railBottom + 0.205);
    frontTab.lineTo(side * 2.257, railBottom - 0.032);
    frontTab.quadraticCurveTo(side * 2.259, 1.633, side * 2.247, 1.594);
    frontTab.lineTo(side * 2.241, 1.435);
    frontTab.lineTo(side * 2.185, 1.435);
    frontTab.lineTo(side * 2.188, 1.597);
    frontTab.quadraticCurveTo(side * 2.198, 1.639, side * 2.198, railBottom - 0.028);
    frontTab.lineTo(side * 2.198, railBottom + 0.205);
    frontTab.closePath();
    const frontGeometry = new THREE.ExtrudeGeometry(frontTab, { depth: 0.23, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 8 });
    mesh(brackets, frontGeometry, strapMetal, 0, 0, frontMountZ - 0.115);
    for (const [x, y] of [[2.257, railBottom + 0.118], [2.247, 1.521]]) {
      cylinder(brackets, satinAluminum, 0.059, 0.020, [side * x, y, frontMountZ], 'x');
      cylinder(brackets, chip, 0.032, 0.025, [side * (x + 0.014), y, frontMountZ], 'x');
      cylinder(brackets, satinAluminum, 0.027, 0.105, [side * (x - 0.047), y, frontMountZ], 'x');
    }

    // The rear pair follows the radius of the lid and returns under the rear rail.
    const rearStrap = new THREE.Shape();
    rearStrap.moveTo(-1.661, 1.374);
    rearStrap.quadraticCurveTo(-1.651, 1.615, -1.544, 1.695);
    rearStrap.quadraticCurveTo(-1.487, 1.746, -1.379, railBottom + 0.021);
    rearStrap.lineTo(rearRailZ + 0.135, railBottom + 0.021);
    rearStrap.lineTo(rearRailZ + 0.135, railBottom - 0.014);
    rearStrap.lineTo(-1.379, railBottom - 0.014);
    rearStrap.quadraticCurveTo(-1.476, 1.714, -1.521, 1.666);
    rearStrap.quadraticCurveTo(-1.625, 1.600, -1.629, 1.370);
    rearStrap.closePath();
    const rearGeometry = new THREE.ExtrudeGeometry(rearStrap, { depth: 0.23, bevelEnabled: false, curveSegments: 16 });
    const rearX = side * 1.39;
    const strap = mesh(brackets, rearGeometry, strapMetal, rearX + 0.115, 0, 0);
    strap.rotation.y = -Math.PI / 2;
    cylinder(brackets, satinAluminum, 0.049, 0.026, [rearX, 1.412, -1.66], 'z');
    cylinder(brackets, chip, 0.025, 0.019, [rearX, 1.412, -1.679], 'z');
    cylinder(brackets, satinAluminum, 0.025, 0.088, [rearX, 1.412, -1.627], 'z');
    cylinder(brackets, satinAluminum, 0.043, 0.024, [rearX, railBottom + 0.017, rearRailZ + 0.09]);
  }

  const cellY = railTop - 0.032;
  box(solarPanel, white, [4.24, 0.028, 2.84], [0, cellY - 0.073, 0], 0.012);
  box(solarPanel, panel, [4.17, 0.063, 2.80], [0, cellY - 0.034, 0], 0.015);
  const busbar = material(0xa7b5bf, { roughness: 0.36, metalness: 0.12 });
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 9; column++) {
      const x = (column - 4) * 0.451;
      const z = (row - 1.5) * 0.671;
      box(solarPanel, cells[(row * 2 + column) % cells.length], [0.429, 0.006, 0.65], [x, cellY, z]);
      for (const offset of [-0.12, 0, 0.12]) {
        box(solarPanel, busbar, [0.006, 0.002, 0.64], [x + offset, cellY + 0.004, z]);
      }
    }
  }

  const antenna = new THREE.Group();
  antenna.name = 'Antenna';
  lid.add(antenna);
  const antennaX = -1.18;
  const antennaZ = -1.51;
  cylinder(antenna, rubber, 0.105, 0.14, [antennaX, 1.75, antennaZ]);
  const spring = Array.from({ length: 31 }, (_, i): XYZ => {
    const angle = i / 30 * Math.PI * 6;
    return [antennaX + 0.042 * Math.cos(angle), 1.82 + i * 0.009, antennaZ + 0.042 * Math.sin(angle)];
  });
  wire(antenna, rubber, spring, 0.013);
  cylinder(antenna, rubber, 0.017, 1.38, [antennaX, 2.76, antennaZ]);
  cylinder(antenna, rubber, 0.03, 0.075, [antennaX, 3.45, antennaZ]);
  const solarLidAnchor: XYZ = [0.57, 1.23, -1.47];
  const antennaLidAnchor: XYZ = [-1.73, 1.23, -1.47];
  const solarLead = material(0xa5342a);
  const junction = box(solarPanel, rubber, [0.30, 0.11, 0.18], [0.63, railTop - 0.144, -1.339], 0.024);
  junction.name = 'Panel junction box';
  const lidCableGland = cylinder(lid, rubber, 0.075, 0.14, [0.29, 1.71, -1.45]);
  lidCableGland.userData.callout = new THREE.Vector3(0, 0.04, -0.07);
  cylinder(lid, metal, 0.067, 0.083, [0.29, 1.443, -1.45]);
  cylinder(lid, metal, 0.075, 0.085, [antennaX, 1.448, antennaZ]);
  for (const x of [0.55, 0.68]) cylinder(solarPanel, rubber, 0.040, 0.044, [x, railTop - 0.152, -1.50], 'z');
  const glandZ = -1.45 - solarPanel.position.z;
  wire(solarPanel, rubber, [[0.55, railTop - 0.152, -1.42], [0.55, railTop - 0.152, -1.52], [0.51, 1.96, -1.64], [0.37, 1.86, -1.72], [0.31, 1.78, glandZ]], 0.021);
  wire(solarPanel, solarLead, [[0.68, railTop - 0.152, -1.42], [0.68, railTop - 0.152, -1.52], [0.64, 1.94, -1.70], [0.44, 1.83, -1.78], [0.27, 1.77, glandZ]], 0.018);
  wire(lid, rubber, [[0.29, 1.405, -1.45], [0.29, 1.38, -1.21], [0.49, 1.38, -1.11], [0.58, 1.26, -1.31], solarLidAnchor], 0.025);
  wire(lid, rubber, [[antennaX, 1.411, antennaZ], [-1.19, 1.38, -1.26], [-1.53, 1.38, -1.14], [-1.72, 1.26, -1.31], antennaLidAnchor], 0.019);
  box(lid, rubber, [0.19, 0.11, 0.13], solarLidAnchor, 0.022).name = 'Solar lid sleeve';
  box(lid, rubber, [0.15, 0.10, 0.11], antennaLidAnchor, 0.022).name = 'Antenna lid sleeve';
  for (const x of [-1.47, 0.47]) box(lid, rubber, [0.13, 0.028, 0.12], [x, 1.369, -1.16], 0.021);

  const interior = new THREE.Group();
  interior.name = 'Base-mounted parts';
  interior.userData.part = 'interior';
  base.add(interior);
  box(interior, material(0xbfa874), [3.67, 0.08, 2.84], [0, 0.23, 0], 0.10);
  box(interior, darkRed, [1.85, 0.11, 1.08], [-0.91, 0.34, 0.35], 0.055);
  const shield = new THREE.Group();
  shield.name = 'Tentacle Shield';
  interior.add(shield);
  box(shield, chip, [1.63, 0.075, 0.93], [-0.985, 0.43, 0.31], 0.04);
  box(shield, white, [0.63, 0.04, 0.83], [-0.55, 0.478, 0.31], 0.03);
  const gold = material(0xa68b44, { metalness: 0.45, roughness: 0.42 });
  decal(shield, markings?.lettering('TENTACLE SHIELD', '#202932'), [0.60, 0.15], [-0.55, 0.500, 0.60], 'top');
  for (const x of [-0.79, -0.63, -0.47, -0.31]) {
    box(shield, chip, [0.112, 0.055, 0.22], [x, 0.518, 0.29], 0.014);
    for (const z of [0.20, 0.25, 0.30, 0.35, 0.40]) {
      for (const side of [-1, 1]) box(shield, metal, [0.029, 0.016, 0.013], [x + side * 0.061, 0.511, z]);
    }
  }
  for (const [x, z] of [[-1.75, 0.71], [-0.25, 0.71], [-0.25, -0.05], [-1.75, -0.05]]) {
    cylinder(shield, metal, 0.041, 0.031, [x, 0.49, z]);
    box(shield, chip, [0.045, 0.005, 0.008], [x, 0.507, z]);
  }

  const circuitBoards = new Map<typeof photographedCircuits[number]['id'], THREE.Group>();
  const probeTerminals: XYZ[] = [];
  photographedCircuits.forEach(({ id, label, color }, index) => {
    const circuit = new THREE.Group();
    circuit.name = id;
    circuit.userData.part = id;
    circuitBoards.set(id, circuit);
    circuit.position.set(-1.66 + 0.245 * index, 0.53, 0.42);
    shield.add(circuit);
    box(shield, rubber, [0.218, 0.045, 0.35], [circuit.position.x, 0.486, 0.42], 0.014);
    box(circuit, material(color, label === 'DO' ? moldedPlastic : undefined), [0.209, 0.054, 0.355], [0, 0, 0], 0.017);
    box(circuit, chip, [0.092, 0.029, 0.118], [0.02, 0.040, 0.032], 0.008);
    for (let pin = 0; pin < 4; pin++) {
      box(circuit, metal, [0.022, 0.019, 0.068], [(pin - 1.5) * 0.044, 0.029, 0.15]);
    }
    for (const z of [-0.02, 0.03, 0.075]) box(circuit, gold, [0.022, 0.018, 0.022], [-0.062, 0.036, z]);
    decal(circuit, markings?.lettering(label, label === 'DO' ? '#302a19' : '#faf9ef'), [0.152, 0.062], [0, 0.029, -0.103], 'top');
    const x = circuit.position.x;
    box(shield, white, [0.205, 0.14, 0.14], [x, 0.55, 0.175], 0.018);
    cylinder(shield, metal, 0.053, 0.23, [x, 0.59, 0.008], 'z');
    for (const z of [0.09, 0.045, -0.08]) cylinder(shield, metal, 0.063, 0.021, [x, 0.59, z], 'z');
    cylinder(shield, rubber, 0.036, 0.064, [x, 0.59, -0.107], 'z');
    probeTerminals.push([x, 0.59, -0.138]);
  });
  // Brackets of light stay attached to the selected board as the camera orbits.
  const highlight = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.244, 0.103, 0.39)),
    new THREE.LineBasicMaterial({ color: 0x64ffd0 }),
  );
  highlight.position.y = 0.025;
  highlight.renderOrder = 3;
  highlight.visible = false;

  const sender = new THREE.Group();
  sender.name = 'OLED sender';
  interior.add(sender);
  box(sender, darkRed, [0.88, 0.09, 0.58], [-0.93, 0.34, 1.02], 0.025);
  box(sender, white, [0.76, 0.054, 0.43], [-0.93, 0.423, 1.02], 0.023);
  box(sender, chip, [0.45, 0.048, 0.25], [-1.01, 0.467, 1.02], 0.024);
  box(sender, material(0x233b50, { roughness: 0.21 }), [0.385, 0.012, 0.198], [-1.015, 0.494, 1.02], 0.014);
  box(sender, metal, [0.14, 0.027, 0.108], [-0.71, 0.461, 1.048], 0.01);
  box(sender, metal, [0.12, 0.071, 0.14], [-0.578, 0.476, 1.02], 0.012);
  box(sender, chip, [0.008, 0.034, 0.106], [-0.514, 0.473, 1.02], 0.003);
  for (const z of [0.84, 1.20]) {
    for (let i = 0; i < 13; i++) cylinder(sender, gold, 0.016, 0.014, [-1.25 + i * 0.052, 0.458, z]);
  }
  const senderAntennaPort: XYZ = [-1.28, 0.471, 1.14];
  cylinder(sender, gold, 0.039, 0.041, senderAntennaPort);
  cylinder(sender, rubber, 0.022, 0.031, [-1.28, 0.501, 1.14]);

  const battery = new THREE.Group();
  battery.name = 'Battery';
  interior.add(battery);
  box(battery, chip, [1.06, 0.74, 0.91], [-0.12, 0.65, -0.92], 0.065);
  box(battery, rubber, [1.045, 0.07, 0.90], [-0.12, 1.012, -0.92], 0.041);
  box(battery, blue, [0.94, 0.28, 0.014], [-0.12, 0.68, -0.463], 0.007);
  decal(battery, markings?.lettering('ELGIN'), [0.79, 0.13], [-0.12, 0.731, -0.453]);
  decal(battery, markings?.lettering('12 V  ·  AGM'), [0.53, 0.075], [-0.12, 0.611, -0.453]);
  for (const [x, surface] of [[-0.47, red], [0.235, rubber]] as const) {
    box(battery, surface, [0.17, 0.064, 0.15], [x, 1.070, -0.568], 0.015);
    box(battery, metal, [0.064, 0.035, 0.098], [x, 1.106, -0.554], 0.009);
    box(battery, metal, [0.051, 0.079, 0.024], [x, 1.140, -0.571], 0.005);
  }
  const controller = new THREE.Group();
  controller.name = 'Solar charge controller';
  interior.add(controller);
  box(controller, rubber, [0.66, 0.37, 1.13], [1.49, 0.48, 0.72], 0.064);
  box(controller, blue, [0.49, 0.036, 1.01], [1.54, 0.671, 0.72], 0.042);
  box(controller, chip, [0.328, 0.027, 0.46], [1.56, 0.699, 0.659], 0.027);
  box(controller, material(0x9aa98f, { roughness: 0.24 }), [0.274, 0.015, 0.404], [1.56, 0.716, 0.659], 0.021);
  for (const z of [0.30, 0.38]) {
    for (const x of [1.43, 1.59]) {
      box(controller, white, [0.103, 0.005, 0.060], [x, 0.690, z], 0.002);
      box(controller, chip, [0.043, 0.005, 0.025], [x, 0.693, z], 0.002);
    }
  }
  for (const z of [0.47, 0.65, 0.83]) {
    cylinder(controller, chip, 0.038, 0.026, [1.306, 0.704, z]);
    cylinder(controller, rubber, 0.027, 0.012, [1.306, 0.719, z]);
  }
  for (const x of [1.51, 1.64]) {
    box(controller, metal, [0.109, 0.034, 0.139], [x, 0.695, 1.088], 0.011);
    box(controller, chip, [0.076, 0.008, 0.108], [x, 0.715, 1.088], 0.006);
    box(controller, white, [0.044, 0.009, 0.077], [x, 0.720, 1.088], 0.004);
  }
  const controllerPorts = [0.35, 0.48, 0.61, 0.74, 0.87, 1].map((z): XYZ => {
    cylinder(controller, chip, 0.033, 0.012, [1.222, 0.666, z]);
    cylinder(controller, rubber, 0.034, 0.06, [1.164, 0.492, z], 'x');
    return [1.143, 0.492, z];
  });

  cylinder(interior, yellow, 0.39, 0.21, [0.67, 0.38, 0.91]);
  cylinder(interior, metal, 0.337, 0.023, [0.67, 0.494, 0.91]);
  for (let i = 0; i < 7; i++) {
    const spoke = box(interior, yellow, [0.63, 0.025, 0.014], [0.67, 0.516, 0.91]);
    spoke.rotation.y = i * Math.PI / 7;
  }
  cylinder(interior, edge, 0.135, 0.020, [0.67, 0.536, 0.91]);
  const coil = Array.from({ length: 97 }, (_, i) => {
    const fraction = i / 96;
    const angle = fraction * Math.PI * 7.35;
    const radius = 0.27 + 0.23 * fraction;
    return [1.24 + radius * Math.cos(angle), 0.359 + 0.044 * fraction, -0.92 + radius * Math.sin(angle)];
  });
  const coilEnd = [1.08, 0.345, -1.45];
  const coilStart = [1.23, 0.343, -0.92];
  for (const [x, , z] of [coilStart, coilEnd]) {
    cylinder(interior, metal, 0.069, 0.041, [x, 0.284, z]);
    cylinder(interior, rubber, 0.045, 0.073, [x, 0.315, z]);
  }
  const storedLead = new THREE.CatmullRomCurve3([coilStart, ...coil, [1.0, 0.365, -1.45], coilEnd].map(point => new THREE.Vector3(...point)));
  mesh(interior, new THREE.TubeGeometry(storedLead, 160, 0.024, 8, false), rubber, 0, 0, 0);
  for (const [x, z, angle] of [[1.29, -0.531, 0.07], [1.60, -1.08, -1.10]]) {
    const tie = box(interior, white, [0.069, 0.029, 0.23], [x, 0.417, z], 0.013);
    tie.rotation.y = angle;
  }

  // These segments show exposed routing. Controller terminal assignments are illustrative.
  const solarBaseAnchor: XYZ = [0.58, 0.88, -1.38];
  const antennaBaseAnchor: XYZ = [-1.73, 0.85, -1.34];
  box(interior, rubber, [0.18, 0.12, 0.13], solarBaseAnchor, 0.022).name = 'Solar base sleeve';
  box(interior, rubber, [0.15, 0.12, 0.11], antennaBaseAnchor, 0.022).name = 'Antenna base sleeve';
  const solarBreakout: XYZ = [0.68, 0.353, -0.39];
  wire(interior, rubber, [solarBaseAnchor, [0.57, 0.62, -1.27], [0.59, 0.35, -0.92], solarBreakout], 0.025);
  box(interior, rubber, [0.12, 0.086, 0.15], solarBreakout, 0.024);
  wire(interior, solarLead, [[0.712, 0.353, -0.35], [0.85, 0.37, -0.11], [0.985, 0.43, 0.20], controllerPorts[0]], 0.018);
  wire(interior, rubber, [[0.648, 0.353, -0.35], [0.76, 0.37, -0.055], [0.91, 0.42, 0.31], controllerPorts[1]], 0.018);
  const powerLeadSleeve: XYZ = [0.12, 0.35, -0.39];
  box(interior, rubber, [0.13, 0.086, 0.15], powerLeadSleeve, 0.024);
  wire(interior, solarLead, [[0.155, 0.35, -0.34], [0.36, 0.34, -0.23], [0.73, 0.34, 0.04], [0.98, 0.39, 0.48], controllerPorts[2]], 0.021);
  wire(interior, rubber, [[0.085, 0.35, -0.34], [0.30, 0.34, -0.16], [0.64, 0.34, 0.13], [0.94, 0.40, 0.55], controllerPorts[3]], 0.021);

  const antennaFeed: XYZ = [-1.79, 0.33, -0.80];
  const senderFeed: XYZ = [-1.36, 0.318, 1.13];
  for (const [x, , z] of [antennaFeed, senderFeed]) {
    cylinder(interior, metal, 0.058, 0.028, [x, 0.285, z]);
    cylinder(interior, rubber, 0.033, 0.077, [x, 0.294, z]);
  }
  wire(interior, rubber, [antennaBaseAnchor, [-1.78, 0.71, -1.20], [-1.80, 0.51, -0.99], antennaFeed], 0.020);
  wire(interior, rubber, [senderFeed, [-1.354, 0.423, 1.12], [-1.338, 0.504, 1.13], [-1.282, 0.512, 1.14]], 0.015);

  const probes: [x: number, radius: number, length: number, surface: THREE.Material][] = [
    [-0.92, 0.065, 0.78, metal], [-0.39, 0.1, 0.34, material(0x696966)],
    [0.27, 0.13, 0.73, rubber], [0.89, 0.103, 0.60, material(0xa47843)],
  ];
  let fittingsCalloutTarget: THREE.Mesh | undefined;
  probes.forEach(([x, radius, length, surface], index) => {
    const z = 0.51 + index * 0.045;
    const tube = new THREE.Group();
    const probe = undersideProbes[index];
    tube.name = probe.name;
    tube.userData.part = probe.id;
    base.add(tube);
    cylinder(tube, index < 2 ? rubber : white, radius + 0.035, 0.17, [x, -0.10, z]);
    const body = cylinder(tube, surface, radius, length, [x, -0.14 - length / 2, z]);
    // The third tip anchors the group label below the row, leaving all four fittings visible.
    if (index === 2) {
      fittingsCalloutTarget = body;
      body.userData.callout = new THREE.Vector3(0, -length / 2, 0);
    }
    if (index === 0) cylinder(tube, darkRed, radius + 0.01, 0.42, [x, -0.35, z]);
    if (index === 3) cylinder(tube, white, radius + 0.025, 0.12, [x, -0.14 - length, z]);
  });

  // The visible leads end at the mounting plate. The underside fittings have no traced assignments.
  probeTerminals.forEach(([x, y, z], index) => {
    const feedZ = -0.57 + index * 0.043;
    cylinder(interior, metal, 0.063, 0.084, [x, 0.309, feedZ]);
    cylinder(interior, rubber, 0.036, 0.069, [x, 0.361, feedZ]);
    wire(interior, rubber, [[x, y, z], [x, 0.59, -0.26], [x, 0.51, feedZ + 0.085], [x, 0.39, feedZ]], 0.024);
  });
  const phBoard = circuitBoards.get('ezo-ph');
  if (!phBoard) throw new Error('Missing photographed pH circuit');
  const phLeadX = phBoard.position.x;
  cylinder(interior, white, 0.030, 0.086, [phLeadX, 0.59, -0.215], 'z');
  decal(interior, markings?.lettering('pH', '#202932'), [0.052, 0.065], [phLeadX, 0.621, -0.215], 'top');
  wire(base, rubber, [[antennaFeed[0], 0.252, antennaFeed[2]], [-1.79, 0.159, -0.60], [-1.76, 0.159, 1.12], [senderFeed[0], 0.159, senderFeed[2]], [senderFeed[0], 0.258, senderFeed[2]]], 0.010);

  // The hinge service loop is illustrative. Its lid endpoint follows the fitted lid.
  const hingeLeads: [name: string, lidEnd: XYZ, baseEnd: XYZ, radius: number][] = [
    ['Solar hinge lead', solarLidAnchor, solarBaseAnchor, 0.025],
    ['Antenna hinge lead', antennaLidAnchor, antennaBaseAnchor, 0.020],
  ];
  const harnesses = hingeLeads.map(([name, lidEnd, baseEnd, radius]) => {
    const lead = wire(root, rubber, [lidEnd, baseEnd], radius);
    lead.name = name;
    return { lidEnd, baseEnd, radius, mesh: lead };
  });
  let currentAngle: number | undefined;
  function setLidAngle(angle: number) {
    if (currentAngle === angle) return;
    currentAngle = angle;
    hinge.rotation.x = -angle;
    hinge.updateMatrix();
    lid.updateMatrix();
    const release = THREE.MathUtils.smoothstep(angle, 0, Math.PI / 10);
    for (const latch of latches) latch.rotation.x = release * 1.75;
    for (const harness of harnesses) {
      const [x, , z] = harness.baseEnd;
      const lidAnchor = new THREE.Vector3(...harness.lidEnd).applyMatrix4(lid.matrix).applyMatrix4(hinge.matrix);
      const route = new THREE.CatmullRomCurve3([
        lidAnchor,
        new THREE.Vector3(x, 1.21 + Math.sin(angle) * 0.20, -1.55),
        new THREE.Vector3(x, 1.04, z + 0.04),
        new THREE.Vector3(...harness.baseEnd),
      ]);
      harness.mesh.geometry.dispose();
      harness.mesh.geometry = new THREE.TubeGeometry(route, 18, harness.radius, 7, false);
    }
  }

  setLidAngle(0);
  const partNodes = {
    'enclosure-base': base,
    'enclosure-lid': lid,
    'solar-mounts': brackets,
    'solar-panel': solarPanel,
    'charge-controller': controller,
    battery,
    'tentacle-shield': shield,
    'esp32-sender': sender,
    antenna,
  } satisfies Partial<Record<InstalledPartId, THREE.Object3D>>;
  for (const [id, node] of Object.entries(partNodes)) node.userData.part = id;

  return { root, base, lid, hinge, hingePin, lidCableGland, fittingsCalloutTarget, handle, solarPanel, interior, circuitBoards, highlight, setLidAngle };
}
