import * as T from "three";

// Tiled textures are painted locally and mipmapped by the renderer.
function paint(size, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"), size);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function grain(ctx, n, random, amount) {
  const image = ctx.getImageData(0, 0, n, n);
  for (let i = 0; i < image.data.length; i += 4) {
    const shade = (random() - 0.5) * amount;
    for (let channel = 0; channel < 3; channel++)
      image.data[i + channel] += shade;
  }
  ctx.putImageData(image, 0, 0);
}

export function shirt() {
  const map = paint(256, (ctx, n) => {
    ctx.fillStyle = "#1c424a";
    ctx.fillRect(0, 0, n, n);
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 256; i += 64) {
        ctx.fillStyle = "#09171dcc";
        ctx.fillRect(i, 0, 29, n);
        ctx.fillStyle = "#090f14";
        ctx.fillRect(i + 9, 0, 11, n);
        ctx.fillStyle = "#c6d0c0bb";
        ctx.fillRect(i + 43, 0, 3, n);
        ctx.fillStyle = "#b3cdd490";
        ctx.fillRect(i + 48, 0, 1, n);
      }
      ctx.translate(n, 0);
      ctx.rotate(Math.PI / 2);
    }
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.98, side: T.DoubleSide });
}

export function checkerTie() {
  const map = paint(64, (ctx, n) => {
    ctx.fillStyle = "#efb624";
    ctx.fillRect(0, 0, n, n);
    ctx.fillStyle = "#261f19";
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillRect(32, 32, 32, 32);
  });
  map.repeat.set(3, 6);
  map.rotation = Math.PI / 5;
  return new T.MeshStandardMaterial({ map });
}

export function weathered(random) {
  const map = paint(512, (ctx, n) => {
    ctx.fillStyle = "#f7f7f7";
    ctx.fillRect(0, 0, n, n);
    for (let i = 0; i < 3600; i++) {
      ctx.fillStyle = "rgba(60,49,36,.032)";
      ctx.fillRect(random() * n, random() * n, random() * 10, random() * 20);
    }
    grain(ctx, n, random, 37);
  });
  const mat = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: 0.89,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      "#include <uv_vertex>",
      `#include <uv_vertex>
      vec3 n=abs(normal);
      vec2 plane=n.y>.68 ? position.xz : (n.x>.68 ? position.zy : position.xy);
      vMapUv=plane*.32;
      vColor.rgb*=.78+.22*smoothstep(.03,.76,abs(position.y));
    `,
    );
  };
  return mat;
}

export function paving(scene, random) {
  const map = paint(1024, (ctx, n) => {
    ctx.fillStyle = "#655f58";
    ctx.fillRect(0, 0, n, n);
    for (let row = 0; row < 16; row++) {
      const count = row % 3 === 0 ? 12 : 10;
      const width = n / count;
      let a = row % 2 ? -width * 0.45 : 0;
      for (let i = 0; i < count; i++) {
        const b =
          (i + 1 - (row % 2 ? 0.45 : 0)) * width +
          (i === count - 1 ? 0 : random() * 26 - 13);
        const shade = 150 + random() * 47;
        for (const x of [a, a + n]) {
          if (x > n) continue;
          const y = row * 64;
          const grad = ctx.createLinearGradient(x, y, x + 10, y + 63);
          for (const [stop, k] of [
            [0, 0.7],
            [0.08, 1.13],
            [0.19, 1],
            [0.89, 0.96],
            [1, 0.68],
          ]) {
            grad.addColorStop(
              stop,
              `rgb(${shade * k},${(shade - 9) * k},${(shade - 21) * k})`,
            );
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x + 1.3, y + 1.4, b - a - 2.6, 61, 4 + random() * 10);
          ctx.fill();
          for (let j = 0; j < 32; j++) {
            ctx.fillStyle = j % 2 ? "#35261a14" : "#fff8e319";
            ctx.fillRect(
              x + random() * (b - a),
              y + random() * 60,
              1 + random() * 7,
              random() * 6,
            );
          }
        }
        a = b;
      }
    }
    grain(ctx, n, random, 56);
  });
  map.repeat.set(8, 2);
  const mat = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.013,
    roughness: 0.94,
  });
  const street = new T.Mesh(new T.PlaneGeometry(29, 7.2), mat);
  street.rotation.x = -Math.PI / 2;
  street.position.set(-2.8, 0, 0);
  street.receiveShadow = true;
  scene.add(street);
}

export function contactShadow(parent, x, z, w, d) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;
      void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;
      void main(){gl_FragColor=vec4(.09,.055,.04,.49*pow(max(0.,1.-length(v)),1.45));}`,
  });
  const patch = new T.Mesh(new T.PlaneGeometry(w, d), material);
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(x, 0.023, z);
  parent.add(patch);
}
