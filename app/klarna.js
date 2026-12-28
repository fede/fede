import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { contactShadow } from "./materials";

export const roomX = 56;
export const threshold = roomX - 9.79;
export const roomEnd = roomX + 11.5;

function klarnaNeon() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  ctx.lineCap = ctx.lineJoin = "round";

  // Single-stroke lowercase lettering, like bent neon tubing.
  const tubes = new Path2D(
    "M80 62 V174 M139 101 L80 140 M103 125 L143 174 " +
      "M172 62 V174 M267 102 V174 " +
      "M299 102 V174 M299 137 Q299 101 340 101 " +
      "M365 174 V102 M365 133 C365 90 428 90 428 131 V174 " +
      "M522 102 V174",
  );
  for (const x of [234, 489]) {
    tubes.moveTo(x + 33, 138);
    tubes.ellipse(x, 138, 33, 36, 0, 0, Math.PI * 2);
  }
  ctx.shadowColor = "#ff128d";
  ctx.strokeStyle = "#ff58ad";
  ctx.lineWidth = 14;
  for (const blur of [64, 32, 12]) {
    ctx.shadowBlur = blur;
    ctx.stroke(tubes);
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#fff5fc";
  ctx.lineWidth = 8;
  ctx.stroke(tubes);

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(3.9, 1.56),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
}

export function klarnaRoom() {
  const room = new T.Group();
  room.position.set(roomX, 0, -2.5);
  const velvet = (color) =>
    new T.MeshPhysicalMaterial({
      color,
      roughness: 0.62,
      sheen: 1,
      sheenColor: "#f2a6c6",
    });
  const pink = velvet("#df88ae"),
    trim = velvet("#f0a9bf"),
    plum = velvet("#632058");
  const wine = new T.MeshStandardMaterial({
    color: "#4b102a",
    roughness: 0.38,
  });
  const brass = new T.MeshStandardMaterial({
    color: "#c4803b",
    metalness: 0.57,
    roughness: 0.32,
  });
  const glow = new T.MeshBasicMaterial({ color: "#fff6d6" });
  const gold = new T.MeshBasicMaterial({ color: "#ffcc70" });
  const pieces = new Map();
  function add(mat, geo, x, y, z) {
    if (!pieces.has(mat)) pieces.set(mat, []);
    pieces.get(mat).push(geo.translate(x, y, z));
  }
  function cushion(mat, x, y, z, w, h, d, r = 0.08) {
    add(mat, new RoundedBoxGeometry(w, h, d, 2, r), x, y, z);
  }
  function rod(mat, x, y, z, r, h, top = r) {
    add(mat, new T.CylinderGeometry(top, r, h, 32), x, y, z);
  }
  function line(mat, points, r) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    add(mat, new T.TubeGeometry(curve, 36, r, 8, false), 0, 0, 0);
  }
  function arch(mat, x, y, z, r, stroke) {
    add(mat, new T.TorusGeometry(r, stroke, 10, 52, Math.PI), x, y, z);
  }
  function panel(x, z, width, h, color, recess = 0) {
    const r = width / 2;
    const path = new T.Shape();
    path.moveTo(-r, 0);
    path.lineTo(r, 0);
    path.lineTo(r, h);
    path.absarc(0, h, r, 0, Math.PI, false);
    path.lineTo(-r, 0);
    add(color, new T.ShapeGeometry(path, 32), x, 0, z - recess);
    for (const [m, t, depth] of [
      [wine, 0.057, 0.02],
      [brass, 0.013, 0.078],
    ]) {
      arch(m, x, h, z + depth, r, t);
      for (const s of [-1, 1]) rod(m, x + r * s, h / 2, z + depth, t, h);
    }
  }
  // Rippling velvet backdrop and upholstered folding screens.
  const doorX = 5.34;
  const wallZ = -3.13;
  const recess = 1.84;
  const curtainX = 0.855;
  const curtain = new T.PlaneGeometry(roomEnd - threshold, 16, 560, 8);
  const pos = curtain.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i);
    pos.setZ(
      i,
      0.115 * Math.sin(x * 16 + y * 0.05) +
        0.055 * Math.sin(x * 29) +
        0.08 * Math.sin(x * 3.4) -
        recess * (1 - T.MathUtils.smoothstep(Math.abs(x + curtainX - doorX), 0.94, 1.15)),
    );
  }
  curtain.computeVertexNormals();
  add(velvet("#360a30"), curtain, curtainX, 7.9, -3.55);
  const rose = velvet("#a83b61");
  for (let i = -5; i <= 6; i++) {
    if (i === 3) continue;
    const x = i * 1.78,
      y = 3.68 + 0.18 * Math.cos(i * 1.9);
    panel(x, wallZ, 1.78, y, rose);
    if (i % 2 === 0) {
      for (const s of [-1, 1])
        line(
          brass,
          [
            [x - 0.57, y - 0.04, -3],
            [x, y + 0.32 * s, -3],
            [x + 0.57, y - 0.04, -3],
          ],
          0.028,
        );
      add(gold, new T.CircleGeometry(0.3, 40), x, y, -2.99);
      add(glow, new T.CircleGeometry(0.219, 40), x, y, -2.98);
      for (let j = 0; j < 20; j++) {
        const a = (j * Math.PI) / 10;
        add(
          glow,
          new T.BoxGeometry(0.052, 0.017, 0.01).rotateZ(a),
          x + 0.263 * Math.cos(a),
          y + 0.263 * Math.sin(a),
          -2.975,
        );
      }
    }
  }
  const sign = klarnaNeon();
  sign.position.set(-1.48, 3.15, -2.86);
  room.add(sign);

  // Amber stairwell behind a partly opened paneled door.
  panel(doorX, wallZ, 1.78, 3.62, gold, recess);
  for (const side of [-1, 1])
    cushion(wine, doorX + side * 0.89, 1.81, wallZ - recess / 2, 0.08, 3.62, recess, 0.02);
  for (let i = 0; i < 8; i++) {
    const front = wallZ - 0.08 - i * 0.22;
    const top = (i + 1) * 0.24;
    cushion(brass, doorX, top / 2, front - 0.11, 1.7, top, 0.22, 0.018);
    cushion(gold, doorX, top - 0.012, front, 1.7, 0.032, 0.02, 0.008);
  }
  const door = new T.Group();
  room.add(door);
  door.position.set(6.22, 0, -2.98);
  door.rotation.y = 1.04;
  const slab = new T.Mesh(
    new RoundedBoxGeometry(1.76, 3.85, 0.117, 3, 0.06),
    wine,
  );
  slab.position.set(-0.88, 1.925, 0);
  door.add(slab);
  for (let i = 0; i < 3; i++) {
    const inset = new T.Mesh(
      new RoundedBoxGeometry(1.47, 1.09, 0.06, 2, 0.03),
      rose,
    );
    inset.position.set(-0.88, 0.68 + i * 1.24, 0.06);
    door.add(inset);
  }
  const knob = new T.Mesh(new T.SphereGeometry(0.096), brass);
  knob.position.set(-1.58, 1.31, 0.17);
  door.add(knob);

  // Concentric padded shells run behind the channel-tufted sofa.
  for (const [x, r, z] of [
    [-3.8, 1.61, -2.54],
    [-1.45, 1.18, -2.43],
    [1.44, 2.11, -2.48],
  ]) {
    add(pink, new T.CircleGeometry(r, 54, 0, Math.PI), x, 1.03, z - 0.13);
    for (let a = r; a > 0.27; a -= 0.152) arch(pink, x, 1.03, z, a, 0.086);
  }
  for (let j = 0; j < 5; j++) {
    cushion(
      j % 2 ? trim : pink,
      -0.79,
      0.115 + j * 0.161,
      -1.77,
      8.88,
      0.201,
      1.54,
      0.095,
    );
    cushion(
      j % 2 ? trim : pink,
      -4.23,
      0.115 + j * 0.161,
      -0.51,
      2.06,
      0.201,
      1.92,
      0.09,
    );
  }
  for (let i = 0; i < 20; i++) {
    const x = -4.96 + i * 0.438;
    cushion(pink, x, 1.2, -2.16, 0.46, 1.07, 0.51, 0.183);
    cushion(trim, x, 0.889, -1.57, 0.46, 0.29, 1.11, 0.132);
  }
  for (let i = 0; i < 4; i++)
    cushion(pink, -5.04, 1.03, -1.52 + i * 0.53, 0.46, 1, 0.59, 0.21);
  for (const x of [-4.22, -2.8, 2.58])
    add(
      plum,
      new RoundedBoxGeometry(0.94, 0.92, 0.37, 4, 0.18)
        .rotateZ(x < 0 ? 0.38 : -0.24)
        .rotateX(-0.24),
      x,
      1.4,
      -1.65,
    );
  contactShadow(room, -0.7, -1.44, 13.3, 3.64);

  // Sculptural reading lamp and fluted side table.
  const wood = new T.MeshStandardMaterial({
    color: "#692815",
    roughness: 0.36,
  });
  const profile = [
    [0.52, 0],
    [0.49, 0.16],
    [0.25, 1.14],
    [0.19, 1.79],
    [0.28, 2.56],
    [0.15, 2.83],
    [0.001, 2.9],
  ];
  add(
    wood,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      36,
    ),
    -6.29,
    0,
    -0.58,
  );
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3,
      x = -6.29 + Math.cos(a) * 0.97,
      z = -0.58 + Math.sin(a) * 0.69,
      y = 3.14 + 0.64 * (j % 3);
    line(
      brass,
      [
        [-6.29, 2.16, -0.58],
        [x, 2.32, z],
        [x, y, z],
      ],
      0.035,
    );
    rod(
      new T.MeshStandardMaterial({ color: "#f9c882", emissive: "#aa6527" }),
      x,
      y,
      z,
      0.29,
      0.45,
      0.17,
    );
    rod(glow, x, y - 0.23, z, 0.274, 0.02);
  }
  const linen = new T.MeshStandardMaterial({ color: "#ffe5be" });
  rod(linen, -3.35, 0.419, 1.32, 0.81, 0.84);
  for (let i = 0; i < 68; i++)
    rod(
      linen,
      -3.35 + 0.804 * Math.cos(i * 0.0924),
      0.409,
      1.32 + 0.804 * Math.sin(i * 0.0924),
      0.04,
      0.78,
    );
  rod(brass, -3.35, 0.078, 1.32, 0.845, 0.049);
  rod(brass, -3.35, 0.86, 1.32, 0.61, 0.045);
  for (let i = 0; i < 7; i++)
    rod(linen, -3.49, 0.93 + i * 0.064, 1.32, 0.167, 0.057);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      x = -3.49 + 0.29 * Math.cos(a),
      z = 1.32 + 0.28 * Math.sin(a),
      y = 1.55 + 0.23 * Math.sin(i * 13);
    line(
      brass,
      [
        [-3.49, 1.23, 1.32],
        [x, y, z],
      ],
      0.012,
    );
    add(i % 2 ? plum : rose, new T.IcosahedronGeometry(0.093, 1), x, y, z);
  }
  contactShadow(room, -3.35, 1.32, 2.7, 2.7);
  for (const [material, geometries] of pieces) {
    const parts = geometries.map((g) => (g.index ? g.toNonIndexed() : g));
    const mesh = new T.Mesh(mergeGeometries(parts), material);
    mesh.receiveShadow = mesh.castShadow =
      material !== glow && material !== gold;
    room.add(mesh);
    parts.forEach((g) => g.dispose());
  }
  const rug = new T.Mesh(new T.PlaneGeometry(roomEnd - threshold, 32), linen);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.855, 0.019, 12.5);
  rug.receiveShadow = true;
  room.add(rug);
  for (const [x, y, z, color, power] of [
    [5.2, 2, -2, 0xffac36, 15],
    [-6, 3, 0, 0xffc077, 18],
    [0, 3, -2.26, 0xff9fc7, 8],
  ]) {
    const light = new T.PointLight(color, power, 7);
    light.position.set(x, y, z);
    room.add(light);
  }
  return room;
}
