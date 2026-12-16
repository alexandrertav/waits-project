import * as THREE from 'three';

// Linear radiance for both the sky and the directions sampled by the river.
export const sunsetSky = `
  vec3 evening(vec3 ray, vec3 sun){
    float altitude=max(ray.y,0.);
    float distanceToSun=length(ray-sun);
    vec3 sky=mix(vec3(.90,.33,.16),vec3(.31,.24,.33),smoothstep(.005,.20,altitude));
    sky=mix(sky,vec3(.105,.17,.29),smoothstep(.12,.46,altitude));
    sky+=vec3(1.1,.43,.09)*exp(-distanceToSun*5.5);
    sky+=vec3(.48,.22,.05)*exp(-distanceToSun*19.);
    return sky;
  }`;

export function createSunset(renderer: THREE.WebGLRenderer){
  const skyScene=new THREE.Scene();
  const sun = new THREE.Uniform(new THREE.Vector3());
  const material=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{sun},
    vertexShader:`varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 sun; varying vec3 direction;
      ${sunsetSky}
      float hash(vec2 p){return fract(sin(dot(p,vec2(43.71,118.63)))*43758.54);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float clouds(vec2 p){return .54*noise(p)+.28*noise(p*2.07+7.)+.13*noise(p*4.3)+.05*noise(p*9.1);}
      void main(){
        vec3 r=normalize(direction);vec3 sky=evening(r,sun);
        vec2 p=r.xz/max(.025,r.y+.093);
        float cloud=clouds(p*vec2(.85,2.2)+vec2(13.,4.));
        float veil=smoothstep(.44,.73,cloud)*smoothstep(.004,.10,r.y);
        sky=mix(sky,vec3(.37,.23,.26),veil*.65);
        sky+=vec3(.45,.17,.06)*veil*smoothstep(.42,.64,clouds(p*vec2(.85,2.2)+vec2(13.,4.08)));
        float angle=length(r-sun);
        sky+=vec3(5.2,2.45,.80)*(1.-smoothstep(.013,.014,angle));
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const dome=new THREE.Mesh(new THREE.SphereGeometry(80,48,24),material);
  skyScene.add(dome);
  let environment: THREE.WebGLRenderTarget | undefined;
  const previousDirection=new THREE.Vector3();
  return {
    paint(camera: THREE.PerspectiveCamera, dir: THREE.Vector3, skyElement: HTMLElement, scene: THREE.Scene){
      sun.value.copy(dir);
      if(dir.distanceToSquared(previousDirection)>.00001){
        dome.position.set(0,0,0);
        const generator=new THREE.PMREMGenerator(renderer);
        environment?.dispose();
        environment=generator.fromScene(skyScene,0,.1,150,{size:128});
        generator.dispose();
        scene.environment=environment.texture;
        scene.environmentIntensity=.50;
        previousDirection.copy(dir);
      }
      dome.position.copy(camera.position);
      renderer.render(skyScene,camera);
      skyElement.style.backgroundImage='url('+renderer.domElement.toDataURL('image/webp',.94)+')';
    },
    invalidate(){previousDirection.set(0,0,0);},
    dispose(){environment?.dispose();dome.geometry.dispose();material.dispose();}
  };
}
