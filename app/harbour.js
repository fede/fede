import * as T from "three";

// A few travelling wave fronts drive both the surface and the broken reflections.
export function harbour(scene) {
  const clock = { value: 0 };
  const water = new T.Mesh(
    new T.PlaneGeometry(52, 25, 220, 96),
    new T.ShaderMaterial({
      uniforms: { time: clock },
      vertexShader: `
      uniform float time;
      varying vec2 p;
      void main(){
        p = position.xy;
        vec3 v = position;
        v.z = .035*sin(p.y*4.+time*1.4+p.x) + .024*cos(p.x*3.-time*1.1+p.y*6.);
        gl_Position = projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
      fragmentShader: `
      uniform float time;
      varying vec2 p;
      void main(){
        float d=12.5-p.y;
        float a=sin(9.*p.y+1.8*time+2.*sin(p.x*3.+time));
        float b=cos(23.*p.y-time*2.+4.*sin(p.x+time*.4)+.7*a);
        float c=cos(4.*p.x+3.*p.y+1.2*time+b*.7);
        float ripple=sin(p.y*61.+p.x*12.+a*3.+b+time*2.8);
        float fine=sin(p.y*110.-p.x*19.+3.*ripple-time*2.4);
        float wave=.34*a+.29*b+.21*c+.11*ripple+.05*fine;
        float quay=1.-smoothstep(0.,1.6,d+.3*wave);
        float reflection=sin(3.14159*(p.x+.32*wave)+d*2.);
        vec3 col=mix(vec3(.008,.074,.103),vec3(.068,.337,.401),.43+.52*wave);
        vec2 boat=(p-vec2(12.4,11.05))/vec2(2.3,.91);
        float hull=length(boat)+.12*ripple+.1*wave;
        col*=.47+.53*smoothstep(.67,1.35,hull);
        col+=vec3(.2,.092,.048)*(1.-smoothstep(.66,1.14,hull));
        col=mix(col,vec3(.01,.069,.103),quay*(.61+.34*reflection));
        col+=vec3(.34,.22,.12)*quay*smoothstep(.63,.98,reflection);
        col+=vec3(.86,.82,.68)*smoothstep(.64,.94,wave+.13*ripple+.13*fine);
        col+=vec3(.36,.53,.55)*(1.-smoothstep(.01,.08,abs(d-.14+.07*a)));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(-14, -0.78, 16.28);
  scene.add(water);
  return (time) => {
    clock.value = time;
  };
}
