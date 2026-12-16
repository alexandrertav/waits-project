import * as THREE from 'three';
import { createAssembly } from '../../src/assembly/assembly';
import { createMarkings } from '../../src/assembly/markings';
import { lightStage } from '../../src/graphics/stage-light';
import { makeRiver, level } from './river';
import { addShoreline } from './shoreline';
import { addLaunch } from './launch';
import { createBoathouse, projectBoathouse, type FacadeOutline } from './boathouse';
import { posterOutline } from './poster-outline';
import { createSunset } from './sunset';

export function mountRiver(host: HTMLElement, sky: HTMLElement, setOutline: (outline: FacadeOutline) => void) {
  const updatePoster = () => setOutline(posterOutline(host.clientWidth, host.clientHeight));
  let renderer: THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});}
  catch{
    updatePoster();
    const observer = new ResizeObserver(updatePoster);
    observer.observe(host);
    return () => observer.disconnect();
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const scene=new THREE.Scene();
  scene.fog=new THREE.FogExp2(0xd99587,.0095);
  const { light, ambient } = lightStage(renderer, scene);
  ambient.color.set(0xffdbd1);ambient.groundColor.set(0x657582);ambient.intensity=1.28;
  light.color.set(0xffbe78);light.intensity=3.6;
  const fill=new THREE.DirectionalLight(0xc2d7ef,.82);
  fill.position.set(3,6,8);scene.add(fill);
  addShoreline(scene);
  const boathouse=createBoathouse();
  scene.add(boathouse);
  const advanceLaunch=addLaunch(boathouse);
  const sunset=createSunset(renderer);
  const river=makeRiver(light);
  scene.add(river.water);
  const {root,interior}=createAssembly(createMarkings());
  interior.visible=false;
  const collarPath: [x: number, z: number][] = [[-1.66,-2.03],[1.66,-2.03],[2.41,-1.45],[2.44,0],[2.4,1.45],[1.73,2.04],[-1.73,2.04],[-2.4,1.45],[-2.44,0],[-2.41,-1.45]];
  const curve=new THREE.CatmullRomCurve3(collarPath.map(([x,z])=>new THREE.Vector3(x,.025,z)),true);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(curve,140,.24,16,true),new THREE.MeshStandardMaterial({color:0x068fd0,roughness:.5})));
  root.rotation.y=-.48;
  root.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}});
  const unit=new THREE.Group();
  unit.add(root);scene.add(unit);
  const camera=new THREE.PerspectiveCamera(38,1,.1,250);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let seconds=0, last=0, frame=0, visible=true;
  function draw(time: number){
    const phase=time*Math.PI/2;
    river.phase.value=phase;
    const nearL=level(-1.85,1.55,phase),nearR=level(1.85,1.55,phase);
    const farL=level(-1.85,-1.55,phase),farR=level(1.85,-1.55,phase);
    unit.position.y=(nearL+nearR+farL+farR)/4;
    unit.rotation.x=-Math.atan2(nearL+nearR-farL-farR,6.2);
    unit.rotation.z=Math.atan2(nearR+farR-nearL-farL,7.4);
    advanceLaunch(time);
    renderer.render(scene,camera);
  }
  function resize(){
    if (renderer.domElement.hidden) return updatePoster();
    const w=host.clientWidth,h=host.clientHeight,aspect=w/h;
    const fraction=aspect<.85?.84:.46;
    const z=5.9/(2*Math.tan(THREE.MathUtils.degToRad(19))*fraction*aspect);
    camera.aspect=aspect;
    camera.position.set(0,1.2+z*.20,z);
    camera.lookAt(0,1.2,0);
    camera.setViewOffset(w,h,-w*(aspect<.85?0:.12),-h*.105,w,h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Keep the landmark on the right-hand waterfront in each camera crop.
    let shoreZ=-90;
    for(let i=0;i<3;i++){
      const center=new THREE.Vector3(0,0,shoreZ).project(camera).x;
      const step=new THREE.Vector3(1,0,shoreZ).project(camera).x-center;
      const scale=Math.min(1.22,.33/(step*7.8))*1.18;
      const x=(.956-center)/step-3.9*scale;
      boathouse.scale.setScalar(scale);
      boathouse.position.set(x,.03,shoreZ);
      shoreZ=-92+3*Math.sin(x*.1);
    }
    setOutline(projectBoathouse(boathouse, camera, w, h));
    const sunX=aspect<.85?.17:.135;
    const direction=new THREE.Vector3(sunX*2-1,0,.5).unproject(camera).sub(camera.position);
    direction.y=(aspect<.85?.024:.064)*Math.hypot(direction.x,direction.z);
    direction.normalize();
    light.position.copy(direction).multiplyScalar(15);
    river.sun.value.copy(direction);
    renderer.setSize(w,h,false);
    sunset.paint(camera,direction,sky,scene);
    draw(seconds);
  }
  function tick(now: number){
    if(last)seconds+=Math.min(.1,(now-last)/1000);
    last=now;draw(seconds);frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);last=0;
    if(!renderer.domElement.hidden && visible && !document.hidden && !motion.matches)frame=requestAnimationFrame(tick);
  }
  function loseContext() {
    renderer.domElement.hidden = true;
    updatePoster();
    sync();
  }
  function restoreContext() {
    sunset.invalidate();
    renderer.domElement.hidden = false;
    resize();
    sync();
  }
  renderer.domElement.addEventListener('webglcontextlost', loseContext);
  renderer.domElement.addEventListener('webglcontextrestored', restoreContext);
  host.append(renderer.domElement);resize();
  const observer=new ResizeObserver(resize);observer.observe(host);
  const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});visibility.observe(host);
  motion.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  return ()=>{
    renderer.domElement.removeEventListener('webglcontextlost', loseContext);
    renderer.domElement.removeEventListener('webglcontextrestored', restoreContext);
    observer.disconnect();visibility.disconnect();cancelAnimationFrame(frame);
    motion.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);
    const resources = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>();
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) return;
      if (object instanceof THREE.InstancedMesh) object.dispose();
      const { geometry, material }: THREE.Mesh | THREE.LineSegments = object;
      resources.add(geometry);
      if (object === river.water) return; // Reflector disposes its own material and render target.
      for (const surface of Array.isArray(material) ? material : [material]) {
        resources.add(surface);
        for (const value of Object.values(surface)) {
          if (value instanceof THREE.Texture) resources.add(value);
        }
      }
    });
    for(const resource of resources)resource.dispose();
    sunset.dispose();river.water.dispose();light.shadow.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  };
}
