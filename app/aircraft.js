import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Station coordinates are along the aircraft, from the radome towards the APU.
const length = 19.2;
const blue = "#123894",
  yellow = "#ffbd00",
  alloy = "#adb7c3",
  rubber = "#171b21";

function paint(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function lettering(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, -0.28, 1, 0, 0);
  ctx.fillStyle = color;
  ctx.font = `900 ${size}px Arial,sans-serif`;
  ctx.letterSpacing = `${-size * 0.08}px`;
  ctx.fillText("SAS", 0, 0);
  ctx.restore();
}

// Paint directly onto the curving skin, including the six windshield panes.
function livery(flybondi) {
  return paint(4096, 768, (ctx) => {
    ctx.scale(4096 / length, 768 / Math.PI);
    ctx.fillStyle = "#f3f6fa";
    ctx.fillRect(0, 0, length, Math.PI);
    ctx.fillStyle = flybondi ? yellow : blue;
    if (flybondi) {
      ctx.beginPath();
      ctx.moveTo(15.3, 0);
      ctx.bezierCurveTo(15.2, 1.6, 13.8, 2.55, 8.3, 2.68);
      ctx.lineTo(7, Math.PI);
      ctx.lineTo(length, Math.PI);
      ctx.lineTo(length, 0);
      ctx.fill();
    } else ctx.fillRect(15.72, 0, 4, Math.PI);
    ctx.strokeStyle = "#b7c1c9";
    ctx.lineWidth = 0.005;
    for (const x of [0.52, 2.24, 6.3, 9.4, 12.8, 15.45]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = "#a7b1bd";
    ctx.fillRect(0.56, 1.56, 1.09, 0.014);
    const windscreen = ctx.createLinearGradient(0, 0.2, 0, 1.44);
    windscreen.addColorStop(0, "#3a576a");
    windscreen.addColorStop(0.7, "#213342");
    windscreen.addColorStop(1, "#101f2c");
    for (const corners of [
      [
        [0.99, 0.025],
        [1.39, 0.024],
        [1.54, 0.667],
        [1.169, 0.784],
      ],
      [
        [1.215, 0.825],
        [1.58, 0.704],
        [1.826, 1.019],
        [1.47, 1.101],
      ],
      [
        [1.523, 1.132],
        [1.858, 1.044],
        [2.08, 1.147],
        [2.018, 1.266],
        [1.658, 1.249],
      ],
    ]) {
      ctx.beginPath();
      for (const [x, y] of corners) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fillStyle = windscreen;
      ctx.fill();
      ctx.strokeStyle = "#111d2a";
      ctx.lineWidth = 0.013;
      ctx.stroke();
    }
    if (flybondi) {
      ctx.fillStyle = yellow;
      ctx.font = "bold 1.53px sans-serif";
      ctx.fillText("flybondi", 3.08, 1.94, 5.28);
      ctx.font = "bold .33px sans-serif";
      ctx.fillText(".com", 5.03, 2.32);
      ctx.fillStyle = "#29282a";
      ctx.font = "bold .28px sans-serif";
      ctx.fillText("La libertad de volar", 11.31, 1.32);
    } else {
      lettering(ctx, 3.24, 1.38, 1.44, "#8c9db2");
      ctx.fillStyle = blue;
      ctx.font = "bold .158px Arial";
      ctx.fillText("SCANDINAVIAN AIRLINES", 6.66, 1.32);
      ctx.fillText("SE-ROX", 13.73, 1.32);
    }
    function pane(x, y, w, h, r, fill, outline) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.lineWidth = 0.012;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
    for (let i = 0; i < 36; i++) {
      const x = 3.19 + i * 0.32;
      if (x < 8.42 || x > 9.48)
        pane(x, 1.467, 0.142, 0.193, 0.067, "#192c3e", "#9fa9b6");
    }
    for (const x of [2.48, 8.53, 9.04, 14.92]) {
      const full = x < 3 || x > 14;
      pane(x, 1.21, 0.442, full ? 1.13 : 0.78, 0.095, null, "#566777");
      pane(x + 0.165, 1.473, 0.111, 0.139, 0.055, "#28394b", "#7b8ea1");
      ctx.fillStyle = "#aab3bf";
      ctx.fillRect(x + 0.085, 1.86, 0.136, 0.035);
      ctx.fillStyle = "#cb523a";
      ctx.fillRect(x + 0.155, 1.247, 0.12, 0.028);
    }
    if (flybondi) {
      ctx.fillStyle = "#64b8ed";
      ctx.fillRect(1.77, 1.64, 0.26, 0.165);
      ctx.fillStyle = "white";
      ctx.fillRect(1.77, 1.695, 0.26, 0.055);
      ctx.fillStyle = yellow;
      ctx.fillRect(1.884, 1.704, 0.032, 0.032);
      return;
    }
    for (const [i, c] of ["#e52c37", "#014786", "#d52331"].entries()) {
      const x = 1.51 + i * 0.191;
      ctx.fillStyle = c;
      ctx.fillRect(x, 1.645, 0.178, 0.118);
      ctx.fillStyle = i === 1 ? "#ffd02f" : "white";
      ctx.fillRect(x + 0.056, 1.645, 0.026, 0.118);
      ctx.fillRect(x, 1.691, 0.178, 0.026);
    }
  });
}

// Each ring: longitudinal position, center height, horizontal and vertical radii.
function loft(rings) {
  const positions = [],
    uv = [],
    index = [];
  const segments = 64;
  rings.forEach(([x, y, r, h = r], i) => {
    for (let j = 0; j <= segments; j++) {
      const a = (2 * Math.PI * j) / segments;
      positions.push(x, y + Math.cos(a) * h, Math.sin(a) * r);
      uv.push(x / length, Math.abs(1 - (j * 2) / segments));
      if (i && j) {
        const p = i * (segments + 1) + j,
          q = p - segments - 1;
        index.push(q - 1, q, p, p, p - 1, q - 1);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function buildJet(flybondi) {
  const accent = flybondi ? yellow : blue;
  const aircraft = new T.Group();
  const skin = loft([
    [0, 1.91, 0.006],
    [0.035, 1.91, 0.156, 0.14],
    [0.12, 1.92, 0.31, 0.27],
    [0.27, 1.94, 0.466, 0.405],
    [0.59, 1.98, 0.671, 0.552],
    [0.93, 2.01, 0.785, 0.649],
    [1.14, 2.06, 0.835, 0.729],
    [1.45, 2.139, 0.91, 0.852],
    [1.81, 2.18, 0.97, 0.967],
    [2.21, 2.2, 1.005, 1.02],
    [2.8, 2.2, 1.02, 1.035],
    [14.85, 2.2, 1.02, 1.035],
    [15.64, 2.23, 0.982, 1.005],
    [16.6, 2.34, 0.843, 0.857],
    [17.5, 2.48, 0.592, 0.614],
    [18.7, 2.67, 0.252, 0.27],
    [19.2, 2.71, 0.146, 0.149],
  ]);
  aircraft.add(
    new T.Mesh(
      skin,
      new T.MeshStandardMaterial({
        map: livery(flybondi),
        roughness: 0.43,
        metalness: 0.13,
      }),
    ),
  );
  const groups = new Map();
  function part(color, geometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (!groups.has(color)) groups.set(color, []);
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    groups.get(color).push(g);
  }
  function box(c, x, y, z, w, h, d, rx, ry, rz) {
    part(c, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  }
  function cylinder(c, x, y, z, r, h, rx = 0, rz = 0) {
    part(c, new T.CylinderGeometry(r, r, h, 32), x, y, z, rx, 0, rz);
  }
  function foil(points, depth) {
    const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, z)));
    const geo = new T.ExtrudeGeometry(shape, {
      depth,
      bevelThickness: 0.025,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    return geo.translate(0, 0, -depth / 2);
  }
  const fin = foil(
    [
      [14.5, 3.12],
      [15.57, 3.55],
      [17.72, 5.98],
      [18.79, 5.98],
      [18.37, 3],
      [16, 2.96],
    ],
    0.111,
  );
  part(accent, fin);
  const tailMark = paint(512, flybondi ? 512 : 256, (ctx) => {
    if (!flybondi) return lettering(ctx, 19, 210, 262, "#ffffff");
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(256, 256, 250, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(256, 256);
    ctx.rotate(0.58);
    ctx.fillStyle = yellow;
    ctx.beginPath();
    ctx.roundRect(-218, -28, 452, 68, 32);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-64, -18);
    ctx.lineTo(46, -145);
    ctx.lineTo(116, -145);
    ctx.lineTo(62, 5);
    ctx.fill();
  });
  const tail = new T.Mesh(
    flybondi
      ? new T.PlaneGeometry(1.72, 1.72)
      : new T.PlaneGeometry(2.07, 1.16),
    new T.MeshBasicMaterial({
      map: tailMark,
      transparent: true,
      depthWrite: false,
    }),
  );
  tail.position.set(flybondi ? 17.54 : 17.63, flybondi ? 4.27 : 4.58, 0.087);
  aircraft.add(tail);
  cylinder(rubber, 19.204, 2.71, 0, 0.135, 0.012, 0, Math.PI / 2);
  function gear(x, z, r) {
    cylinder("#707e88", x, 0.87, z, 0.067, 1.18);
    cylinder(alloy, x, 0.58, z, 0.048, 0.61);
    box("#7e8b95", x + 0.19, 0.89, z, 0.067, 0.91, 0.065, 0, 0, -0.53);
    for (const s of [-1, 1]) {
      cylinder(rubber, x, r, z + s * r * 0.48, r, r * 0.69, Math.PI / 2);
      cylinder(alloy, x, r, z + s * r * 0.836, r * 0.55, 0.034, Math.PI / 2);
      cylinder(
        "#49535a",
        x,
        r,
        z + s * r * 0.921,
        r * 0.224,
        0.032,
        Math.PI / 2,
      );
      box("#ffc12f", x + s * r * 1.11, 0.052, z, 0.127, 0.104, r * 1.97);
    }
  }
  gear(2.39, 0, 0.22);
  for (const side of [-1, 1]) {
    gear(10.75, side * 1.72, 0.315);
    const wing = (color, points, elevation, depth) =>
      part(
        color,
        foil(
          points.map(([x, z]) => [x, z * side]),
          depth,
        ),
        0,
        elevation,
        0,
        Math.PI / 2 - side * 0.066,
      );
    wing(
      "#c7d0db",
      [
        [6.6, 0.76],
        [11, 9.01],
        [11.72, 9.01],
        [11.36, 4.75],
        [11.88, 0.76],
      ],
      1.51,
      0.108,
    );
    wing(
      "#9aa9b7",
      [
        [10.94, 1],
        [10.9, 4.76],
        [11.55, 8.94],
        [11.67, 8.94],
        [11.31, 4.76],
        [11.83, 1],
      ],
      1.57,
      0.014,
    );
    wing(
      "#f7fafc",
      [
        [6.59, 0.82],
        [10.99, 9],
        [11.1, 9],
        [6.81, 0.82],
      ],
      1.566,
      0.013,
    );
    part(
      accent,
      foil(
        [
          [10.98, 2.08],
          [11.78, 3.41],
          [12.02, 3.41],
          [11.7, 2.08],
        ],
        0.034,
      ),
      0,
      0,
      side * 8.68,
      side * 0.156,
    );
    part(
      side > 0 ? "#ec2435" : "#05c796",
      new T.SphereGeometry(0.057),
      11,
      2.17,
      side * 9.02,
    );
    wing(
      "#f3f6fc",
      [
        [15.82, 0.38],
        [18.13, 3.53],
        [18.85, 3.53],
        [17.97, 0.38],
      ],
      2.56,
      0.081,
    );
    for (const z of [2.54, 4.62, 6.71]) {
      part(
        "#e0e3e8",
        new T.SphereGeometry(1, 16, 10).scale(0.79, 0.092, 0.103),
        11.12,
        1.39 + z * 0.066,
        z * side,
      );
    }
    const z = side * 3.19;
    box("#9da9b5", 8.55, 1.48, z, 1.46, 0.39, 0.24, 0, 0, -0.08);
    part(
      accent,
      loft([
        [6.69, 0.97, 0.629],
        [6.87, 0.97, 0.69],
        [7.19, 0.97, 0.705],
        [8.06, 0.97, 0.66],
        [8.57, 0.97, 0.543],
        [8.71, 0.97, 0.482],
      ]),
      0,
      0,
      z,
    );
    part(
      "#e4e9ef",
      new T.TorusGeometry(0.594, 0.061, 12, 48),
      6.69,
      0.97,
      z,
      0,
      Math.PI / 2,
    );
    cylinder("#111924", 6.75, 0.97, z, 0.578, 0.09, 0, Math.PI / 2);
    for (let j = 0; j < 22; j++) {
      const a = (j * Math.PI) / 11;
      box(
        "#495465",
        6.694,
        0.97 + Math.cos(a) * 0.322,
        z + Math.sin(a) * 0.322,
        0.031,
        0.44,
        0.046,
        a + 0.32,
      );
    }
    part(
      "#242f39",
      new T.ConeGeometry(0.154, 0.25, 28),
      6.61,
      0.97,
      z,
      0,
      0,
      Math.PI / 2,
    );
    cylinder(alloy, 8.735, 0.97, z, 0.475, 0.12, 0, Math.PI / 2);
    cylinder("#323a42", 8.823, 0.97, z, 0.41, 0.078, 0, Math.PI / 2);
  }
  for (const [color, parts] of groups) {
    aircraft.add(
      new T.Mesh(
        mergeGeometries(parts),
        new T.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.17 }),
      ),
    );
    parts.forEach((g) => g.dispose());
  }
  aircraft.children.forEach((m) => {
    m.castShadow = !m.material.transparent;
    m.receiveShadow = true;
  });
  return aircraft;
}

export function parkJets(scene, offset, flybondi) {
  const template = buildJet(flybondi);
  // Turn the SAS stands toward the back of the apron to clear Klarna.
  const jets = [];
  for (const x of flybondi ? [20.8, 36.8] : [19.7, 33.8]) {
    const jet = template.clone();
    jet.position.set(x + offset, 0, -3.1);
    jet.rotation.y = flybondi ? 0.81 : 1.3;
    scene.add(jet);
    jets.push(jet);
  }
  return jets;
}
