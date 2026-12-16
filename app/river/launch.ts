import * as THREE from 'three';
import { level } from './river';

// Bow points down local +X. Hull stations narrow into a raised stem.
function makeHull(){
  const stations: [x: number, halfWidth: number, rim: number][] = [[-1.45,.32,.29],[-.95,.46,.34],[.05,.49,.35],[.8,.38,.4],[1.29,.18,.48],[1.58,.015,.54]];
  const vertices: number[] = [], colors: number[] = [];
  const paints=[0x283d49,0x174c59,0xb86445,0xf2e2b8,0xaf7950];
  function ring([x,w,rim]: (typeof stations)[number]): THREE.Vector3Tuple[]{
    return [[x,-.19,0],[x,-.07,w*.70],[x,.11,w*.95],[x,.16,w],[x,rim,w],[x,rim,-w],[x,.16,-w],[x,.11,-w*.95],[x,-.07,-w*.70]];
  }
  function triangle(a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, c: THREE.Vector3Tuple, paint: number){
    vertices.push(...a,...b,...c);
    const {r,g,b:blue}=new THREE.Color(paint);
    colors.push(r,g,blue,r,g,blue,r,g,blue);
  }
  const bands=[0,1,2,3,4,3,2,1,0];
  const rings=stations.map(ring);
  for(let i=1;i<rings.length;i++){
    const prev=rings[i-1],next=rings[i];
    for(let j=0;j<bands.length;j++){
      const k=(j+1)%bands.length, paint=paints[bands[j]];
      triangle(prev[j],next[j],next[k],paint);
      triangle(prev[j],next[k],prev[k],paint);
    }
  }
  for(const end of [rings[0],rings[rings.length - 1]]){
    for(let j=1;j<end.length-1;j++)triangle(end[0],end[j],end[j+1],paints[1]);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide}));
}

export function addLaunch(dock: THREE.Group){
  const route=new THREE.CatmullRomCurve3([
    [0,2.48],[1.10,2.57],[2.05,3.55],[1.10,6.05],[-1.4,8.9],[-8,11],[-12,9],[-12.4,6.4],[-9,4.1],[-3,2.55]
  ].map(([x,z])=>new THREE.Vector3(x,0,z)),true);
  const craft=new THREE.Group();
  dock.add(craft);
  craft.add(makeHull());
  function box(size: THREE.Vector3Tuple, position: THREE.Vector3Tuple, color: number){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),new THREE.MeshStandardMaterial({color}));
    mesh.position.set(...position);craft.add(mesh);return mesh;
  }
  box([1.20,.33,.66],[-.08,.51,0],0xf4e4bb);
  box([1.14,.28,.67],[-.09,.77,0],0x224957);
  for(const x of [-.65,-.11,.48])box([.045,.31,.68],[x,.77,0],0xe1cda5);
  box([1.50,.075,.87],[-.14,.95,0],0xf3e4c4);
  box([.15,.38,.25],[-1.48,.22,0],0x26373a);
  const windshield=box([.07,.29,.60],[.49,.76,0],0x58818a);
  windshield.rotation.z=.17;
  box([.035,.54,.035],[-1.05,.65,0],0xb78e55);
  box([.28,.14,.018],[-1.18,.86,0],0xc45239);
  box([.49,.11,.60],[-1,.39,0],0xc39566);

  // Two low, tapered crests open behind the transom while the launch is underway.
  const wake=new THREE.Group(), foam=new THREE.MeshBasicMaterial({
    color:0xffe8bd,transparent:true,depthWrite:false,side:THREE.DoubleSide
  });
  craft.add(wake);wake.position.x=-1.36;
  for(const side of [-1,1]){
    const shape=new THREE.Shape();
    shape.moveTo(0,.27*side);
    shape.quadraticCurveTo(-1.35,.53*side,-3.3,1.18*side);
    shape.quadraticCurveTo(-1.65,.44*side,0,.22*side);
    const ribbon=new THREE.Mesh(new THREE.ShapeGeometry(shape),foam);
    ribbon.rotation.x=Math.PI/2;wake.add(ribbon);
  }

  const p=new THREE.Vector3(),heading=new THREE.Vector3(),world=new THREE.Vector3();
  function advance(time: number){
    // Start on approach. The five-second dwell spans the wrap of the travel phase.
    const travel=(time+18)%28;
    const u=Math.min(travel/23,1);
    const distance=u*u*(3-2*u);
    route.getPointAt(distance,p);route.getTangentAt(distance,heading);
    craft.position.copy(p);world.copy(p);dock.localToWorld(world);
    const phase=time*Math.PI/2;
    craft.position.y=(level(world.x,world.z,phase)-dock.position.y)/dock.scale.y;
    craft.rotation.y=-Math.atan2(heading.z,heading.x);
    craft.rotation.z=.012*Math.sin(phase+world.x);
    craft.rotation.x=.025*Math.sin(phase+world.z);
    const speed=4*u*(1-u);
    wake.visible=speed>.035;
    wake.scale.x=Math.max(.01,speed);
    wake.position.y=.035;
    foam.opacity=.45*speed;
  }
  return advance;
}
