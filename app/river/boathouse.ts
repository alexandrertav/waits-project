import * as THREE from 'three';

export type FacadeOutline = ReadonlyArray<readonly [x: number, y: number]>;

// Walk the annex and gabled roof in the same local coordinates as the meshes below.
const facadeOutline: THREE.Vector3Tuple[] = [
  [-3.62,.28,.77], [-3.62,1.31,.77], [-3.68,1.31,.86], [-3.68,1.43,.86],
  [-3.68,1.43,-1.18], [-1.34,1.43,-1.18], [-1.35,1.91,-1.28],
  [2.47,2.99,-1.28], [2.47,2.99,.96], [3.57,2.21,.96],
  [3.48,2.14,.87], [3.48,.28,.87],
];

export function projectBoathouse(building: THREE.Group, camera: THREE.Camera, width: number, height: number): FacadeOutline {
  return facadeOutline.map(([x, y, z]) => {
    const point = building.localToWorld(new THREE.Vector3(x, y, z)).project(camera);
    return [(1 + point.x) * width / 2, (1 - point.y) * height / 2];
  });
}

// Small shoreline study based on the supplied GNU waterfront photograph.
export function createBoathouse() {
  const building = new THREE.Group();
  building.name = 'GNU boathouse';
  building.rotation.y = -.16;
  const brick = new THREE.MeshStandardMaterial({color:0xac5e44});
  const trim = new THREE.MeshStandardMaterial({color:0xc4bdac});
  const roof = new THREE.MeshStandardMaterial({color:0x60676b,roughness:.82});
  const dock = new THREE.MeshStandardMaterial({color:0xa99577});
  const blue = new THREE.MeshStandardMaterial({color:0x316db0});

  function box(material: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);
    building.add(mesh);
    return mesh;
  }
  box(dock,7.8,.32,3.45,0,.12,0);
  box(brick,2.45,1.05,1.85,-2.39,.80,-.16);
  box(trim,2.57,.12,2.03,-2.39,1.37,-.16);
  box(blue,1.42,.09,.54,-2.30,.96,.88);
  box(roof,1.22,.62,.05,-2.30,.59,.78);

  const front = new THREE.Shape();
  front.moveTo(-1.26,.28);
  front.lineTo(3.48,.28);
  front.lineTo(3.48,2.19);
  front.lineTo(2.47,2.91);
  front.lineTo(-1.26,1.86);
  front.closePath();
  const shell=new THREE.Mesh(new THREE.ExtrudeGeometry(front,{depth:2.06,bevelEnabled:false}),brick);
  shell.position.z=-1.19;
  building.add(shell);
  for(const [x1,y1,x2,y2] of [[-1.35,1.86,2.47,2.94],[2.47,2.94,3.55,2.17]]) {
    const panel=box(roof,Math.hypot(x2-x1,y2-y1),.10,2.24,(x1+x2)/2,(y1+y2)/2,-.16);
    panel.rotation.z=Math.atan2(y2-y1,x2-x1);
  }

  // A masked facade plane carries the sawtooth glazing, brick courses and painted sign.
  const canvas=document.createElement('canvas');
  canvas.width=720;canvas.height=400;
  const ctx=canvas.getContext('2d');
  if (!ctx) throw new Error('A 2D canvas is required to draw the boathouse facade');
  ctx.beginPath();ctx.moveTo(0,400);ctx.lineTo(720,400);ctx.lineTo(720,110);
  ctx.lineTo(566,0);ctx.lineTo(0,160);ctx.closePath();ctx.clip();
  ctx.fillStyle='#ad634b';ctx.fillRect(0,0,720,400);
  ctx.strokeStyle='#b98060';ctx.lineWidth=1.2;ctx.beginPath();
  for(let y=0;y<400;y+=10){
    ctx.moveTo(0,y);ctx.lineTo(720,y);
    for(let x=(y%20?12:0);x<720;x+=25){ctx.moveTo(x,y);ctx.lineTo(x,y+10);}
  }
  ctx.stroke();
  ctx.save();ctx.beginPath();ctx.moveTo(266,104);ctx.lineTo(553,24);
  ctx.lineTo(553,172);ctx.lineTo(266,172);ctx.closePath();ctx.clip();
  ctx.fillStyle='#9cc7d4';ctx.fillRect(260,0,300,176);
  ctx.fillStyle='#35454a';for(let x=260;x<560;x+=24)ctx.fillRect(x,0,3,176);
  ctx.fillRect(260,112,300,4);ctx.restore();
  ctx.fillStyle='#bdbbad';ctx.fillRect(258,172,300,27);
  ctx.fillStyle='#3b4140';ctx.fillRect(270,200,269,200);ctx.fillRect(28,229,94,171);
  ctx.fillRect(636,177,46,83);
  ctx.font='bold 49px Arial';ctx.fillStyle='#14354c';ctx.fillText('G.N.UNIÃO',27,209);
  ctx.fillStyle='#66c7f0';ctx.fillText('G.N.UNIÃO',25,206);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(4.74,2.63),
    new THREE.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.4,roughness:.85}));
  face.position.set(1.11,1.595,.88);building.add(face);

  for(let x=-3.7;x<=3.7;x+=.9)box(trim,.035,.32,.035,x,.43,1.62);
  box(trim,7.4,.035,.035,0,.59,1.62);
  return building;
}
