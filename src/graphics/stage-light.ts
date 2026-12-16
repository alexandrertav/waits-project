import * as THREE from 'three';
export function lightStage(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const ambient = new THREE.HemisphereLight(0xecf8ff, 0xa9a38b, 2.15);
  scene.add(ambient);
  const light = new THREE.DirectionalLight(0xfff3de, 2.5);
  light.position.set(-5, 9, 6);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 35 });
  light.shadow.normalBias = 0.025;
  scene.add(light);
  return { light, ambient };
}