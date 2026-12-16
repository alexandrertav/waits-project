import * as THREE from 'three';
import { sunsetSky } from './sunset';
import { Reflector } from 'three/addons/objects/Reflector.js';

// Local heights are shared with the float's four world-space contact points.
const waves: [amplitude: number, kx: number, kz: number, harmonic: number][] = [[.065,.20,.72,1],[.026,-.55,.89,2],[.012,.83,1.72,3]];
export function level(x: number, z: number, phase: number) {
  return waves.reduce((sum,[a,kx,kz,n])=>sum+a*Math.sin(kx*x+kz*z+n*phase),0);
}
const field = waves.map(([a,kx,kz,n]) =>
  a+' * sin(dot(p, vec2('+kx+', '+kz+')) + '+n+'.0 * phase)').join(' + ');

export function makeRiver(light: THREE.DirectionalLight) {
  const geometry = new THREE.PlaneGeometry(1,1,180,230);
  const positions = geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
    const depth=positions.getY(i)+.5;
    const z=10-185*Math.pow(depth,2.8);
    positions.setXYZ(i,positions.getX(i)*(50+180*depth*depth),-z,0);
  }
  geometry.computeBoundingSphere();
  const water = new Reflector(geometry,{textureWidth:768,textureHeight:512,multisample:0,clipBias:.002,shader:{
    // Reflector fills these three uniforms when it constructs the shader material.
    uniforms: { tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null } },
    vertexShader:`
      uniform mat4 textureMatrix; uniform float phase;
      varying vec4 mirrorUV; varying vec3 world;
      void main(){
        vec2 p=vec2(position.x,-position.y);
        vec3 point=vec3(position.xy,${field});
        world=(modelMatrix*vec4(point,1.)).xyz;
        mirrorUV=textureMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform sampler2D tDiffuse; uniform float phase; uniform vec3 sun;
      varying vec4 mirrorUV; varying vec3 world;
      ${sunsetSky}
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,79.1)))*4375.13);}
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      float surface(vec2 p){
        float swell=${field};
        float bend=1.7*sin(p.x*.69+p.y*.53+phase)+.6*sin(p.x*1.9-p.y*.38-phase);
        float variation=noise(p*.64+vec2(.2*sin(phase),.2*cos(phase)));
        return swell+.009*(.3+variation)*sin(p.y*7.3+p.x*.95+bend+phase*2.+variation*9.)
          +.004*sin(p.y*13.-p.x*2.4+bend*1.4+phase*3.+variation*6.);
      }
      void main(){
        vec2 p=world.xz;
        vec2 slope=vec2(surface(p+vec2(.015,0))-surface(p-vec2(.015,0)),
                        surface(p+vec2(0,.015))-surface(p-vec2(0,.015)))/.03;
        float detail=1.-1.*smoothstep(12.,90.,-p.y);
        vec3 n=normalize(vec3(-slope.x*detail,1.,-slope.y*detail));
        vec3 eye=normalize(cameraPosition-world);
        float fresnel=.10+.64*pow(1.-max(dot(n,eye),0.),2.3);
        vec3 ray=reflect(-eye,n);
        vec3 sky=evening(ray,sun)*.79;
        vec2 uv=mirrorUV.xy/mirrorUV.w+slope*.072*detail;
        vec4 reflected=texture2D(tDiffuse,clamp(uv,.001,.999));
        vec3 reflection=mix(sky,reflected.rgb*.78,reflected.a*.74);
        float diffuse=.5+.5*max(dot(n,sun),0.);
        vec3 body=mix(vec3(.035,.085,.090),vec3(.052,.121,.116),smoothstep(-.07,.08,world.y))*diffuse;
        vec3 col=mix(body,reflection,fresnel);
        // Broken strokes travel along the swell, with irregular lengths and cross-current spacing.
        float variation=noise(p*vec2(.9,1.6));
        float band=sin(dot(p,vec2(.96,5.7))+3.8*variation+1.8*sin(p.x*.77+p.y*.37)+phase);
        float breaks=sin(p.x*2.8+p.y*1.3+sin(p.y*.72-phase));
        float glint=smoothstep(.88,.99,band)*smoothstep(.22,.81,breaks)*smoothstep(.25,.68,variation)*detail;
        col+=vec3(.065,.09,.08)*glint;
        // Roughness spreads the reflected disk into a path of separate lit ripples.
        vec3 halfway=normalize(eye+sun);
        float specular=max(dot(n,halfway),0.);
        float solarPath=pow(specular,180.)*.28+pow(specular,1200.)*1.8;
        col+=vec3(2.6,1.25,.36)*solarPath*(1.-reflected.a*.8);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }});
  water.rotation.x=-Math.PI/2;
  if (!(water.material instanceof THREE.ShaderMaterial)) throw new Error('Expected a river shader material');
  const phase = new THREE.Uniform(0);
  const sun = new THREE.Uniform(light.position.clone().normalize());
  Object.assign(water.material.uniforms, { phase, sun });
  return { water, phase, sun };
}
