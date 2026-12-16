import * as THREE from 'three';

export function addShoreline(scene: THREE.Scene) {
  // Low, overlapping crowns form the delta bank in silhouette.
  let seed=83;
  function random(){
    seed=(1664525*seed+1013904223)>>>0;
    return seed/4294967296;
  }
  const count=1350;
  const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),
    new THREE.MeshStandardMaterial({roughness:1}),count);
  const tree=new THREE.Object3D();
  for(let i=0;i<count;i++){
    const x=(random()-.5)*260;
    const grove=.5+.5*Math.sin(x*.13+Math.sin(x*.07)*1.5);
    const density=.3+.7*grove;
    const hue=random();
    const height=(.35+random()*1.85)*density;
    tree.position.set(x,height*.38,-95+3*Math.sin(x*.1)-random()*9);
    tree.scale.set(.5+random()*1.7,height,.6+random()*1.2);
    tree.rotation.set(random()*.25,random()*6,random()*.25);tree.updateMatrix();
    crowns.setMatrixAt(i,tree.matrix);
    crowns.setColorAt(i,new THREE.Color().setHSL(.30+hue*.11,.28,.016+hue*.047));
  }
  scene.add(crowns);
}
