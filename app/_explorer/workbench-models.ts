import * as THREE from 'three';
import type { Assembly } from '../../src/assembly/assembly';
import { assemblyIds, type InstalledPartId } from '../../src/catalog/component-catalog.ts';

export { assemblyIds, benchIds, catalog, enclosureShellIds, exploreIds } from '../../src/catalog/component-catalog.ts';

// Three.js userData also carries labels for geometry outside the catalog.
const installedIds: ReadonlySet<unknown> = new Set(assemblyIds);

export function isInstalledPartId(value: unknown): value is InstalledPartId {
  return installedIds.has(value);
}

export function collectMeshes(root: THREE.Object3D) {
  const meshes: THREE.Mesh[] = [];
  const groups = new Map<InstalledPartId, THREE.Mesh[]>();
  root.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh) || !mesh.visible || mesh.material.transparent) return;
    meshes.push(mesh);
    let node: THREE.Object3D | null = mesh;
    while (node && !node.userData.part) node = node.parent;
    const id: unknown = mesh.userData.pick ?? node?.userData.part;
    if (!isInstalledPartId(id)) return;
    mesh.userData.pick = id;
    const members = groups.get(id);
    if (members) members.push(mesh);
    else groups.set(id, [mesh]);
  });
  return { meshes, groups };
}

export function separateParts(
  assembly: Assembly, ids: readonly InstalledPartId[], originalMaterials?: ReadonlyMap<THREE.Mesh, THREE.Material>,
) {
  assembly.root.updateMatrixWorld(true);
  const { groups } = collectMeshes(assembly.root);
  return ids.map(id => {
    const model = new THREE.Group();
    const members = groups.get(id);
    if (!members) throw new Error(`Missing assembly model for ${id}`);
    for (const source of members) {
      const mesh = source.clone(false);
      mesh.material = originalMaterials?.get(source) ?? source.material;
      source.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
      model.add(mesh);
    }
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const scale = 1 / Math.max(size.x, size.y, size.z);
    const holder = new THREE.Group();
    model.position.set(-center.x, -bounds.min.y, -center.z);
    holder.scale.setScalar(scale);
    holder.add(model);
    return holder;
  });
}
