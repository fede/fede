import * as T from "three";
import { parkJets } from "./aircraft";
import { buenosAires, cityStart } from "./buenos-aires";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { harbour } from "./harbour";
import { contactShadow, paving, shirt, weathered } from "./materials";

const cream = "#fff1cf",
  metal = "#263946",
  glass = "#325464",
  gold = "#ffbf24";
const ink = "#271f25",
  white = "#fff9ec",
  green = "#15665d";

function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}

// Shared primitives for jointed characters. Scenery is baked once per district.
export function makeWorld(scene) {
  let seed = 123;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const cube = new T.BoxGeometry();
  const sphere = new T.SphereGeometry(0.5, 16, 12);
  const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 24);
  const cone = new T.ConeGeometry(0.5, 1, 8);
  const materials = new Map();
  function mesh(parent, geo, color, x, y, z, w, h, d) {
    if (!color.isMaterial && !materials.has(color))
      materials.set(color, new T.MeshStandardMaterial({ color }));
    const m = new T.Mesh(geo, color.isMaterial ? color : materials.get(color));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (p, ...args) => mesh(p, cube, ...args);
  const ball = (p, ...args) => mesh(p, sphere, ...args);
  const tube = (p, ...args) => mesh(p, cylinder, ...args);
  const tip = (p, ...args) => mesh(p, cone, ...args);
  function sign(parent, text, color, x, y, z, w, h, italic = false) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = color;
    ctx.font = `${italic ? "italic" : ""} 900 110px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(text, 256, 104, 490);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const label = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    label.position.set(x, y, z);
    parent.add(label);
    return label;
  }
  function bake(root) {
    root.updateMatrixWorld(true);
    const parts = [];
    const labels = [];
    root.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.material.map) {
        labels.push(obj);
        return;
      }
      const geo = obj.geometry.index
        ? obj.geometry.toNonIndexed()
        : obj.geometry.clone();
      geo.applyMatrix4(obj.matrixWorld);
      const colors = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3)
        obj.material.color.toArray(colors, i);
      geo.setAttribute("color", new T.BufferAttribute(colors, 3));
      parts.push(geo);
    });
    labels.forEach((label) => scene.attach(label));
    scene.remove(root);
    const solid = new T.Mesh(mergeGeometries(parts), weathered(random));
    solid.receiveShadow = solid.castShadow = true;
    scene.add(solid);
    parts.forEach((g) => g.dispose());
  }

  const bud = new T.IcosahedronGeometry(0.5, 0);
  function bouquet(p, x, y, z, span, count) {
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4;
      const offset = (random() - 0.5) * span;
      const height = random() * 0.17;
      const bloom = [cream, "#d91d46", "#fb6960", "#efb7dc"][i % 4];
      mesh(
        p,
        bud,
        i % 2 ? "#34632e" : "#47772f",
        x + offset,
        y + height * 0.5,
        z + 0.102 * Math.sin(angle),
        0.147,
        0.29,
        0.112,
      ).rotation.z = angle;
      const center = x + offset + 0.07 * Math.sin(angle);
      for (let j = 0; j < 4; j++)
        mesh(
          p,
          bud,
          bloom,
          center + 0.029 * Math.cos(j * 1.57),
          y + 0.099 + height + 0.029 * Math.sin(j * 1.57),
          z + 0.138 * Math.sin(angle),
          0.057,
          0.06,
          0.067,
        );
    }
  }
  function flowers(p, x, z) {
    tube(p, "#ac5435", x, 0.22, z, 0.54, 0.43, 0.54);
    tube(p, "#df774d", x, 0.4, z, 0.6, 0.12, 0.6);
    ball(p, "#34632e", x, 0.489, z, 0.55, 0.21, 0.51);
    bouquet(p, x, 0.565, z, 0.61, 29);
  }
  function facade(p, x, color, shop) {
    const house = group(p, x, 0, -3.55);
    const trim = shop ? "#fbe2ba" : "#f5d7a8";
    box(house, color, 0, 4, -2.6, 5.99, 8, 5.2);
    box(house, "#897869", 0, 0.24, 0, 6, 0.48, 0.14);
    for (const y of [3.32, 3.49, 6.48, 7.92])
      box(house, trim, 0, y, 0.04, 6, 0.1, 0.22);
    for (let j = 0; j < 10; j++)
      box(house, "#928271", -2.7 + j * 0.6, 0.24, 0.074, 0.59, 0.44, 0.038);
    tube(house, "#53453b", 2.83, 3.5, 0.19, 0.095, 7, 0.095);
    for (let j = 0; j < 6; j++)
      tube(house, metal, 2.83, 0.55 + j * 1.1, 0.19, 0.14, 0.075, 0.14);
    for (let i = 0; i < 16; i++)
      box(house, "#ead1a8", -2.85, i * 0.5 + 0.23, 0.035, 0.28, 0.46, 0.11);
    for (const y of [1.71, 4.91, 7.32])
      for (const a of [-1.87, 0, 1.87]) {
        if (y < 2 && a === 0) continue;
        box(house, cream, a, y, 0.065, 1.28, 1.99, 0.15);
        box(
          house,
          random() > 0.7 ? "#c98743" : glass,
          a,
          y,
          0.15,
          1.1,
          1.82,
          0.06,
        );
        for (const s of [-1, 1]) {
          box(house, "#c6aa8c", a + s * 0.61, y, 0.08, 0.085, 2.07, 0.22);
          box(
            house,
            "#ffde97",
            a + s * 0.46,
            y - 0.11,
            0.186,
            0.13,
            1.44,
            0.02,
          );
        }
        box(house, trim, a, y + 1, 0.13, 1.46, 0.1, 0.3);
        if (y > 2 || (!shop && a < 0)) {
          box(house, "#7c4831", a, y - 0.86, 0.29, 1.18, 0.22, 0.28);
          bouquet(house, a, y - 0.713, 0.31, 1.08, 24);
        }
        for (const side of [-1, 1])
          box(
            house,
            "#5f8791",
            a + side * 0.28,
            y + 0.59,
            0.19,
            0.49,
            0.53,
            0.03,
          );
        box(house, cream, a, y, 0.21, 0.055, 1.85, 0.06);
        for (const b of [-0.28, 0.31])
          box(house, cream, a, y + b, 0.21, 1.1, 0.058, 0.06);
        box(house, "#fff6df", a, y - 1, 0.14, 1.47, 0.11, 0.4);
      }
    box(house, cream, 0, 1.39, 0.13, 1.54, 2.78, 0.24);
    box(house, green, 0, 1.36, 0.28, 1.27, 2.54, 0.1);
    for (const side of [-1, 1]) {
      box(house, "#0e4847", side * 0.28, 1.01, 0.34, 0.48, 1.2, 0.05);
      box(house, glass, side * 0.28, 2.08, 0.34, 0.48, 0.72, 0.05);
      box(house, "#ada494", 0, 0.1, 0.36, 1.72, 0.2, 0.67);
    }
    ball(house, gold, 0.46, 1.27, 0.42, 0.12, 0.12, 0.12);
    for (const s of [-1, 1]) {
      for (const h of [0.57, 1.22]) {
        box(house, "#267368", s * 0.28, h, 0.375, 0.385, 0.54, 0.04);
        box(house, "#1b5c50", s * 0.28, h, 0.401, 0.3, 0.43, 0.02);
      }
      box(house, trim, s * 0.746, 1.27, 0.24, 0.141, 2.52, 0.17);
      box(house, cream, s * 0.746, 2.47, 0.24, 0.214, 0.1, 0.26);
      box(house, "#7b6550", s * 0.39, 2.08, 0.41, 0.04, 0.78, 0.07);
    }
    if (!shop) {
      for (let j = -6; j <= 6; j++) {
        const rad = (j * Math.PI) / 13;
        box(
          house,
          trim,
          Math.sin(rad) * 0.746,
          2.48 + Math.cos(rad) * 0.746,
          0.23,
          0.17,
          0.22,
          0.28,
        ).rotation.z = -rad;
      }
      box(house, cream, 0, 3.17, 0.34, 0.2, 0.32, 0.16);
      box(house, "#152e4d", 1.005, 1.85, 0.115, 0.36, 0.27, 0.1);
      sign(
        house,
        String(25 + (2 * (x - 1)) / 6),
        cream,
        1.005,
        1.85,
        0.17,
        0.28,
        0.23,
      );
    }
    if (shop) {
      for (let i = -7; i <= 7; i++) {
        const c = i % 2 ? green : cream;
        box(house, c, i * 0.37, 2.97, 0.71, 0.37, 0.1, 1.45).rotation.x = 0.27;
        box(house, c, i * 0.37, 2.67, 1.39, 0.37, 0.27, 0.07);
      }
      box(house, green, 0, 3.65, 0.41, 2.6, 0.63, 0.17);
      sign(house, "K A F É", cream, 0, 3.65, 0.51, 2.1, 0.52);
      const board = group(house, -0.88, 0, 1.51);
      board.rotation.y = 0.45;
      for (const s of [-1, 1])
        box(board, "#935328", 0, 0.48, s * 0.16, 0.58, 1, 0.08).rotation.x =
          -s * 0.31;
      box(board, "#193737", 0, 0.52, 0.2, 0.49, 0.8, 0.066).rotation.x = -0.31;
      for (const [j, text] of ["FIKA", "KAFFE", "KANELBULLAR"].entries())
        sign(
          board,
          text,
          cream,
          0,
          0.76 - j * 0.18,
          0.18 + j * 0.058,
          0.41,
          j === 0 ? 0.19 : 0.096,
        ).rotation.x = -0.31;
      for (const a of [-1.9, 1.9]) {
        tube(house, metal, a, 0.4, 1.05, 0.08, 0.8, 0.08);
        tube(house, "#c98245", a, 0.78, 1.05, 0.83, 0.09, 0.83);
        tube(house, white, a, 0.846, 1.05, 0.23, 0.023, 0.23);
        tube(house, white, a, 0.916, 1.05, 0.135, 0.122, 0.135);
        tube(house, "#40251a", a, 0.979, 1.05, 0.113, 0.006, 0.113);
        mesh(
          house,
          new T.TorusGeometry(0.036, 0.011, 6, 10),
          white,
          a + 0.076,
          0.917,
          1.05,
          1,
          1,
          1,
        );
        tube(house, white, a - 0.18, 0.846, 1.176, 0.22, 0.026, 0.22);
        ball(house, "#c57530", a - 0.18, 0.893, 1.176, 0.18, 0.066, 0.18);
        for (const side of [-1, 1]) {
          const seat = group(house, a + side * 0.63, 0, 1.05);
          box(seat, "#bb7134", 0, 0.43, 0, 0.42, 0.09, 0.48);
          box(seat, "#c68335", side * 0.19, 0.72, 0, 0.07, 0.53, 0.48);
          for (const leg of [-1, 1])
            for (const a of [-1, 1])
              box(seat, metal, a * 0.15, 0.21, leg * 0.16, 0.038, 0.43, 0.038);
        }
      }
    } else {
      const flag = group(house, 0.84, 2.97, 0.2);
      flag.rotation.y = -0.45;
      tube(flag, metal, 0, 0.72, 1.12, 0.05, 2.34, 0.05).rotation.x =
        Math.PI / 2;
      ball(flag, gold, 0, 0.72, 2.29, 0.12, 0.12, 0.12);
      box(flag, "#1276bf", 0, 0.25, 1.55, 0.034, 0.96, 1.45);
      box(flag, "#ffce1f", 0, 0.25, 1.55, 0.045, 0.18, 1.45);
      box(flag, "#ffce1f", 0, 0.25, 1.37, 0.05, 0.96, 0.18);
      flowers(house, -1.24, 0.65);
      flowers(house, 1.58, 0.61);
    }
  }
  const street = group(scene);
  for (let i = -3; i <= 1; i++)
    facade(
      street,
      i * 6 + 1,
      ["#cf7053", "#e8ba66", "#ab4735", "#e9a23e", "#ca7250"][i + 3],
      i === 0,
    );
  box(street, "#1a4266", -2.66, 2.86, -3.18, 1.7, 0.34, 0.1);
  sign(street, "SKEPPSBRON", white, -2.66, 2.86, -3.12, 1.5, 0.255);
  // Parked city bicycles against the shopfronts.
  for (const x of [-2.18, 4.4]) {
    const bike = group(street, x, 0, -2.86);
    for (const s of [-1, 1]) {
      mesh(
        bike,
        new T.TorusGeometry(0.33, 0.035, 6, 24),
        metal,
        s * 0.53,
        0.36,
        0,
        1,
        1,
        1,
      );
      for (let k = 0; k < 6; k++)
        box(bike, "#948f83", s * 0.53, 0.36, 0, 0.013, 0.64, 0.012).rotation.z =
          (k * Math.PI) / 6;
      box(bike, "#3f6b74", s * 0.265, 0.38, 0.024, 0.56, 0.043, 0.04);
      box(
        bike,
        "#225e6d",
        s * 0.253,
        0.626,
        0.024,
        0.042,
        0.73,
        0.044,
      ).rotation.z = -s * 0.75;
    }
    box(bike, metal, -0.08, 0.618, 0, 0.038, 0.69, 0.04).rotation.z = 0.28;
    box(bike, "#814527", -0.17, 0.94, 0, 0.27, 0.083, 0.15);
    box(bike, metal, 0.48, 0.735, 0.02, 0.046, 0.87, 0.05).rotation.z = 0.16;
    box(bike, metal, 0.45, 1.14, 0, 0.03, 0.04, 0.44);
  }
  paving(scene, random);
  box(street, "#9d8b7a", -3, -0.21, 0, 32, 0.35, 7.3);
  box(street, "#b4ae9e", -4, -0.4, -11, 32, 0.7, 16);
  for (const side of [-1, 1])
    for (let i = -18; i < 13; i++) {
      box(street, "#b2a495", i * 0.92, 0.012, side * 1.95, 0.907, 0.034, 0.23);
      if (i % 4 === 0)
        for (let j = 0; j < 9; j++)
          box(
            street,
            metal,
            i * 0.92 - 0.21 + j * 0.05,
            0.035,
            side * 1.95,
            0.029,
            0.01,
            0.152,
          );
    }
  for (const x of [-11, -5, 1, 7]) contactShadow(scene, x, -3.4, 12, 3.7);
  for (const x of [-0.9, 2.9]) contactShadow(scene, x, -2.54, 2.7, 1.6);
  box(street, "#b0a08f", -4, -0.55, 3.59, 32, 1.1, 0.42);
  const waves = harbour(scene);
  for (let i = -15; i < 12; i++) {
    box(street, "#8b7c70", i, -0.47, 3.8, 0.98, 0.92, 0.12);
    box(street, "#ccbfaa", i, -0.1, 3.6, 0.99, 0.21, 0.55);
    if (i % 3 === 0) tube(street, "#684834", i, -0.45, 3.97, 0.23, 1.32, 0.23);
  }
  const boat = group(scene, -1.6, -0.71, 5.23);
  ball(boat, white, 0, 0.02, 0, 4.4, 1.18, 1.61);
  ball(boat, "#a0522c", 0, 0.23, 0, 4.42, 0.87, 1.64);
  box(boat, cream, -0.31, 0.73, 0, 1.85, 0.59, 1.12);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      box(boat, glass, -0.91 + i * 0.59, 0.8, s * 0.57, 0.51, 0.35, 0.04);
    box(boat, glass, -0.31 + 0.924 * s, 0.8, 0, 0.039, 0.35, 1.02);
    for (let j = -1; j <= 1; j++)
      tube(boat, white, j * 1.25, 0.33, 0.75 * s, 0.16, 0.46, 0.16);
  }
  box(boat, "#fcf5e2", -0.31, 1.06, 0, 2, 0.12, 1.31);
  tube(boat, metal, -0.73, 1.51, 0, 0.046, 0.91, 0.046);
  box(boat, "#1264aa", -1.05, 1.72, 0, 0.64, 0.39, 0.025);
  box(boat, gold, -1.05, 1.72, 0, 0.64, 0.08, 0.033);
  box(boat, gold, -0.96, 1.72, 0, 0.08, 0.39, 0.037);
  for (let i = -8; i < 6; i++) {
    const x = i * 2;
    tube(street, metal, x, 0.38, 3.49, 0.135, 0.76, 0.135);
    ball(street, metal, x, 0.78, 3.49, 0.23, 0.17, 0.23);
    for (let j = 0; j < 6; j++)
      box(
        street,
        metal,
        x + (j + 0.5) / 3,
        0.47 + 0.027 * (j - 2.5) ** 2,
        3.49,
        0.36,
        0.038,
        0.038,
      ).rotation.z = (j - 2.5) * 0.16;
  }
  const twig = new T.CylinderGeometry(0.024, 0.085, 1.64, 7);
  const leaf = new T.IcosahedronGeometry(0.5, 0);
  const canopy = new T.InstancedMesh(
    leaf,
    new T.MeshStandardMaterial({ roughness: 0.99 }),
    3 * 15 * 220,
  );
  const cluster = new T.Object3D();
  let count = 0;
  for (const x of [-11, -5.5, 9.8]) {
    contactShadow(scene, x, 2.75, 2.6, 2);
    mesh(
      street,
      new T.CylinderGeometry(0.089, 0.18, 3, 10),
      "#61412c",
      x,
      1.5,
      2.75,
      1,
      1,
      1,
    );
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        r = 0.65 + random() * 0.59,
        y = 2.96 + random() * 1.66;
      const dx = Math.cos(a) * r,
        dz = Math.sin(a) * r;
      const stem = mesh(
        street,
        twig,
        "#67412b",
        x + dx * 0.5,
        y - 1,
        2.75 + dz * 0.5,
        1,
        1.32,
        1,
      );
      stem.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(dx, 2, dz).normalize(),
      );
      for (let j = 0; j < 220; j++) {
        const u = random() * 2 - 1,
          v = random() * 2 - 1,
          offset = random() - 0.5;
        cluster.position.set(
          x + dx + 0.56 * u,
          y + offset - 0.19 * (u * u + v * v),
          2.75 + dz + 0.58 * v,
        );
        cluster.scale.set(
          0.09 + random() * 0.24,
          0.025 + random() * 0.041,
          0.11 + random() * 0.24,
        );
        cluster.rotation.set(
          random() * 1.6,
          random() * 6,
          random() * 1.4 - 0.7,
        );
        cluster.updateMatrix();
        canopy.setMatrixAt(count, cluster.matrix);
        canopy.setColorAt(
          count++,
          new T.Color().setHSL(
            0.188 + random() * 0.1,
            0.51 + random() * 0.29,
            0.178 + offset * 0.22 + random() * 0.125,
          ),
        );
      }
    }
  }
  canopy.castShadow = canopy.receiveShadow = true;
  scene.add(canopy);
  for (const x of [-7, -2.7, 5.6, 10]) {
    contactShadow(scene, x, 3.02, 0.85, 0.85);
    for (const y of [0.09, 0.39, 0.54, 2.77, 3.39])
      tube(
        street,
        metal,
        x,
        y,
        3.02,
        y < 1 ? 0.27 : 0.38,
        0.064,
        y < 1 ? 0.27 : 0.38,
      );
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        tube(
          street,
          metal,
          x + a * 0.12,
          3.15,
          3.02 + b * 0.12,
          0.029,
          0.5,
          0.029,
        );
    tube(street, metal, x, 1.46, 3.02, 0.09, 2.92, 0.09);
    tube(street, metal, x, 0.22, 3.02, 0.2, 0.44, 0.2);
    tube(street, metal, x, 2.89, 3.02, 0.4, 0.1, 0.4);
    tube(street, "#fff0b3", x, 3.15, 3.02, 0.34, 0.45, 0.34);
    tip(street, metal, x, 3.53, 3.02, 0.59, 0.36, 0.59);
    ball(street, metal, x, 3.76, 3.02, 0.1, 0.16, 0.1);
  }
  for (const x of [-8, 3.4]) {
    contactShadow(scene, x, 2.75, 3.1, 1.3);
    for (const a of [-0.83, 0.83]) {
      box(street, metal, x + a, 0.71, 3.04, 0.061, 0.69, 0.06);
      for (const z of [2.48, 2.9])
        tube(street, metal, x + a, 0.55, z, 0.053, 0.48, 0.053);
      box(street, metal, x + a, 0.76, 2.7, 0.08, 0.048, 0.56);
    }
    for (let i = 0; i < 4; i++)
      box(street, "#b76835", x, 0.47, 2.42 + i * 0.16, 2, 0.08, 0.144);
    for (let i = 0; i < 3; i++)
      box(street, "#bf753f", x, 0.69 + i * 0.16, 2.99, 2, 0.14, 0.08);
    for (const s of [-0.8, 0.8])
      box(street, metal, x + s, 0.23, 2.7, 0.08, 0.46, 0.56);
  }
  bake(street);

  function airport(offset, flybondi) {
    const apron = group(scene, offset);
    box(apron, "#aaa9a3", 33, -0.14, -8, 43, 0.24, 62);
    for (let i = 0; i < 11; i++)
      for (let j = -9; j < 5; j++)
        box(
          apron,
          ["#bcb9af", "#c4bfb4", "#c8c5bb"][Math.floor(random() * 3)],
          13.7 + i * 4,
          -0.026,
          2 + j * 4,
          3.975,
          0.05,
          3.975,
        );
    for (const z of [-1.2, 3.8])
      box(apron, z < 0 ? gold : "#cf4535", 31, 0.01, z, 38, 0.014, 0.1);
    for (let i = 0; i < 25; i++)
      box(apron, white, 12 + i * 1.4, 0.011, 2.8, 0.88, 0.012, 0.096);
    for (let i = 0; i < 8; i++) {
      const x = 13 + i * 3.8;
      box(apron, "#f66821", x, 0.05, -2.3, 0.43, 0.1, 0.43);
      tip(apron, "#f66821", x, 0.37, -2.3, 0.37, 0.67, 0.37);
      tube(apron, white, x, 0.38, -2.3, 0.21, 0.13, 0.21);
    }
    parkJets(scene, offset, flybondi);
    for (const x of [18.6, 40]) {
      const stand = group(apron, x, 0.014, -3.1);
      stand.rotation.y = 0.81;
      box(stand, gold, 9, 0, 0, 21, 0.009, 0.096);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 19; j++)
          box(stand, white, 1 + j, 0.001, side * 9.75, 0.57, 0.009, 0.073);
        for (let j = 0; j < 3; j++)
          box(
            stand,
            gold,
            1.47 + 0.45 * j,
            0.005,
            side * 0.41,
            0.073,
            0.009,
            0.82,
          );
      }
    }
    for (const x of [23, 35]) {
      box(apron, "#383d40", x - 1, 0.012, 0.7, 2.55, 0.014, 1.21);
      sign(
        apron,
        flybondi ? (x === 23 ? "B01" : "B02") : x === 23 ? "A02" : "A03",
        gold,
        x - 1,
        0.024,
        0.7,
        2.1,
        1,
      ).rotation.x = -Math.PI / 2;
    }
    box(apron, glass, 15, 2.2, -6, 8, 4.4, 3);
    for (let i = 0; i < 9; i++)
      box(apron, metal, 11 + i, 2.2, -4.49, 0.08, 4.4, 0.1);
    box(apron, metal, 15, 3.2, -4.39, 8, 1, 0.1);
    sign(
      apron,
      flybondi ? "Flybondi" : "SAS Scandinavian Airlines",
      flybondi ? gold : white,
      15,
      3.2,
      -4.32,
      flybondi ? 3.3 : 7,
      0.62,
    );
    bake(apron);
  }
  airport(0, false);
  airport(56, true);

  const player = group(scene);
  contactShadow(player, 0, 0, 1.36, 0.94);
  const torso = group(player, 0, 0.97, 0);
  torso.name = "torso";
  const skin = "#dc986c",
    denim = shirt(),
    pants = "#a08152";
  // Lathed cross-sections let the clothes taper and fold at the joints.
  function form(p, color, x, y, z, depth, profile) {
    const g = new T.LatheGeometry(
      profile.map(([height, r]) => new T.Vector2(r, height)),
      20,
    );
    return mesh(p, g, color, x, y, z, 1, 1, depth);
  }
  form(torso, denim, 0, 0, 0, 0.65, [
    [-0.1, 0.01],
    [-0.09, 0.27],
    [-0.055, 0.276],
    [0.05, 0.25],
    [0.09, 0.264],
    [0.19, 0.23],
    [0.37, 0.251],
    [0.52, 0.296],
    [0.603, 0.26],
    [0.67, 0.116],
    [0.69, 0],
  ]);
  form(torso, white, 0, 0, 0.15, 0.44, [
    [-0.078, 0.08],
    [0.1, 0.07],
    [0.34, 0.068],
    [0.55, 0.087],
    [0.633, 0.058],
  ]);
  ball(torso, metal, 0, 0.29, -0.208, 0.455, 0.675, 0.29);
  ball(torso, "#29323a", 0, 0.18, -0.319, 0.362, 0.336, 0.109);
  tube(torso, skin, 0, 0.682, 0, 0.2, 0.21, 0.2);
  for (const s of [-1, 1]) {
    ball(torso, metal, s * 0.195, 0.49, 0.113, 0.061, 0.323, 0.068).rotation.x =
      -0.32;
    ball(
      torso,
      denim,
      s * 0.118,
      0.606,
      0.128,
      0.112,
      0.172,
      0.044,
    ).rotation.z = -s * 0.5;
    ball(torso, denim, s * 0.145, 0.388, 0.142, 0.125, 0.16, 0.044);
    ball(torso, "#b0aa8e", s * 0.145, 0.418, 0.165, 0.018, 0.018, 0.018);
  }
  const head = group(torso, 0, 0.856, 0.035);
  head.name = "head";
  head.scale.setScalar(0.63);
  head.rotation.x = -0.13;
  form(head, skin, 0, 0, 0, 1.13, [
    [-0.27, 0.065],
    [-0.21, 0.177],
    [-0.147, 0.209],
    [0.015, 0.24],
    [0.2, 0.233],
    [0.28, 0.1],
    [0.3, 0],
  ]);
  ball(head, "#724531", 0, -0.185, 0.04, 0.421, 0.207, 0.427);
  ball(head, skin, 0, -0.141, 0.215, 0.273, 0.121, 0.1);
  ball(head, white, 0, -0.15, 0.261, 0.139, 0.026, 0.018);
  ball(head, ink, 0, 0.19, -0.064, 0.56, 0.413, 0.575);
  for (let i = 0; i < 31; i++) {
    const a = i * 2.4;
    ball(
      head,
      i % 3 ? "#302422" : "#3b2c25",
      0.197 * Math.cos(a),
      0.288 + random() * 0.068,
      0.186 * Math.sin(a),
      0.16,
      0.131,
      0.188,
    ).rotation.z = a;
  }
  box(head, ink, 0, 0.054, 0.27, 0.45, 0.018, 0.026);
  ball(head, skin, 0, -0.044, 0.269, 0.087, 0.109, 0.091);
  const limbs = [];
  for (const s of [-1, 1]) {
    ball(head, skin, 0.243 * s, 0, 0, 0.096, 0.152, 0.093);
    ball(
      head,
      "#142129",
      0.125 * s,
      0.018,
      0.252,
      0.214,
      0.141,
      0.06,
    ).rotation.y = 0.31 * s;
    box(head, ink, 0.229 * s, 0.036, 0.124, 0.024, 0.022, 0.221);
    ball(head, "#87969f", 0.1 * s, 0.047, 0.284, 0.081, 0.013, 0.012);
    const leg = group(player, 0.133 * s, 0.966, 0);
    form(leg, pants, 0, 0, 0, 1.17, [
      [-0.489, 0.079],
      [-0.435, 0.11],
      [-0.37, 0.103],
      [-0.34, 0.118],
      [-0.11, 0.123],
      [0, 0.12],
      [0.072, 0.04],
    ]);
    const knee = group(leg, 0, -0.438, 0);
    form(knee, pants, 0, 0, 0, 1.08, [
      [-0.412, 0.092],
      [-0.382, 0.105],
      [-0.36, 0.089],
      [-0.33, 0.1],
      [-0.288, 0.084],
      [-0.14, 0.104],
      [-0.065, 0.101],
      [-0.041, 0.115],
      [0.018, 0.103],
      [0.074, 0.04],
    ]);
    const boot = group(knee, 0, -0.412, 0);
    ball(boot, "#64422f", 0, 0.003, 0.051, 0.201, 0.189, 0.331);
    ball(boot, "#312820", 0, -0.063, 0.058, 0.209, 0.1, 0.349);
    for (let i = 0; i < 3; i++)
      box(
        boot,
        "#be9461",
        0,
        0.074 - i * 0.007,
        0.084 + i * 0.026,
        0.104,
        0.011,
        0.011,
      );
    const arm = group(torso, s * 0.282, 0.547, 0);
    arm.name = `arm${s}`;
    form(arm, denim, 0, 0, 0, 1.04, [
      [-0.37, 0.072],
      [-0.33, 0.096],
      [-0.3, 0.088],
      [-0.29, 0.099],
      [-0.24, 0.091],
      [-0.077, 0.108],
      [0, 0.1],
      [0.062, 0.078],
      [0.091, 0],
    ]);
    const elbow = group(arm, 0, -0.32, 0);
    elbow.name = `elbow${s}`;
    form(elbow, denim, 0, 0, 0, 1.09, [
      [-0.316, 0.079],
      [-0.27, 0.074],
      [-0.25, 0.09],
      [-0.23, 0.081],
      [-0.1, 0.093],
      [-0.064, 0.083],
      [0.014, 0.086],
      [0.05, 0],
    ]);
    ball(elbow, skin, 0, -0.384, 0, 0.115, 0.196, 0.13);
    ball(elbow, skin, -0.05 * s, -0.36, 0.055, 0.06, 0.104, 0.062);
    if (s === 1) ball(elbow, ink, 0, -0.405, 0.061, 0.135, 0.135, 0.088).name = "leash";
    limbs.push({ s, arm, leg, knee, boot, elbow });
  }
  const dog = group(scene);
  contactShadow(dog, 0, 0, 0.92, 1.47);
  ball(dog, white, 0, 0.42, 0, 0.45, 0.49, 0.92);
  const collar = group(dog, 0, 0.54, 0.26);
  ball(collar, "#108f97", 0, 0, 0, 0.49, 0.44, 0.18);
  ball(dog, "#108f97", 0, 0.42, -0.075, 0.466, 0.51, 0.09);
  box(dog, green, 0, 0.65, 0.1, 0.08, 0.067, 0.36);
  tip(dog, gold, 0, 0.42, 0.46, 0.31, 0.34, 0.09).rotation.z = Math.PI;
  const muzzle = group(dog, 0, 0.72, 0.39);
  ball(muzzle, white, 0, 0, 0.07, 0.42, 0.47, 0.52);
  ball(muzzle, white, 0, -0.07, 0.22, 0.34, 0.3, 0.46);
  ball(muzzle, ink, 0, -0.057, 0.435, 0.14, 0.105, 0.08);
  ball(muzzle, "#fa8892", 0, -0.21, 0.31, 0.11, 0.155, 0.08);
  const paws = [];
  for (const s of [-1, 1]) {
    tip(muzzle, white, s * 0.139, 0.268, 0, 0.195, 0.34, 0.125).rotation.z =
      -s * 0.2;
    tip(
      muzzle,
      "#f89e92",
      s * 0.14,
      0.26,
      0.042,
      0.103,
      0.21,
      0.068,
    ).rotation.z = -s * 0.2;
    ball(muzzle, ink, s * 0.146, 0.042, 0.208, 0.069, 0.069, 0.069);
    for (const t of [-1, 1]) {
      const paw = group(dog, s * 0.14, 0.39, t * 0.265);
      ball(paw, white, 0, -0.053, 0, 0.169, 0.327, 0.21);
      tube(paw, white, 0, -0.212, 0, 0.093, 0.255, 0.093);
      ball(paw, white, 0, -0.34, 0.041, 0.149, 0.113, 0.198);
      paws.push({ paw, phase: s * t });
    }
  }
  const tail = group(dog, 0, 0.51, -0.36);
  tip(tail, white, 0, 0.094, -0.18, 0.103, 0.47, 0.1).rotation.x = -1.14;
  const cord = new T.Line(
    new T.BufferGeometry().setFromPoints(
      Array.from({ length: 13 }, () => new T.Vector3()),
    ),
    new T.LineBasicMaterial({ color: ink }),
  );
  cord.frustumCulled = false;
  scene.add(cord);
  let traffic;
  function pose(time, step, pace) {
    if (player.position.x > cityStart - 23) {
      traffic ??= buenosAires(scene, {
        group,
        box,
        tube,
        mesh,
        sign,
        bake,
        random,
      });
      traffic(time);
    }
    waves(time);
    boat.position.y = -0.71 + 0.048 * Math.sin(1.47 * time);
    boat.rotation.z = 0.024 * Math.cos(1.64 * time);
    boat.rotation.x = 0.042 * Math.sin(time);
    const swing = Math.sin(step) * pace;
    torso.position.y =
      0.97 - Math.abs(swing) * 0.037 + Math.sin(time * 3) * 0.006;
    head.rotation.y = 0.13 * Math.sin(time * 1.8);
    for (const { arm, leg, s, knee, boot, elbow } of limbs) {
      arm.rotation.x = s * swing * 0.36 + 0.09;
      arm.rotation.z = s * 0.101;
      elbow.rotation.x =
        -0.3 - (s === 1 ? 0.22 : 0) - Math.max(0, -s * swing) * 0.21;
      leg.rotation.x = -s * swing * 0.45 - 0.095;
      knee.rotation.x = 0.164 + Math.max(0, s * Math.cos(step)) * pace * 0.68;
      boot.rotation.x = -(leg.rotation.x + knee.rotation.x) * 0.63;
      leg.position.y = 0.966 - 0.064 * Math.abs(swing);
    }
    for (const { paw, phase } of paws)
      paw.rotation.x = phase * Math.sin(step * 1.65) * pace * 0.64;
    tail.rotation.y = 0.72 * Math.sin(time * 10);
    muzzle.rotation.z = 0.085 * Math.sin(time * 3);
    const from = limbs[1].elbow.localToWorld(new T.Vector3(0, -0.4, 0.07));
    const to = collar.localToWorld(new T.Vector3(0, 0.166, 0));
    const attr = cord.geometry.attributes.position;
    for (let i = 0; i < 13; i++) {
      const f = i / 12;
      const v = from.clone().lerp(to, f);
      attr.setXYZ(i, v.x, v.y - 0.56 * f * (1 - f), v.z);
    }
    attr.needsUpdate = true;
  }
  return { player, dog, boat, pose };
}
