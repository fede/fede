import * as T from "three";
import { parkJets } from "./aircraft";
import { buenosAires, cityStart } from "./buenos-aires";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { harbour } from "./harbour";
import { checkerTie, contactShadow, paving, shirt, weathered } from "./materials";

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
  const bookingPoint = new T.Vector3();
  function cafeMusician(seat) {
    const guest = group(seat, 0, 0, 0.03);
    guest.rotation.y = 1.18;
    const coat = "#b4452c", jeans = "#263a52", skin = "#bc7952", hair = "#30201e";
    // Bent legs and forearms are in chair-local coordinates, facing the table.
    function limb(color, start, end, width) {
      const a = new T.Vector3(...start), b = new T.Vector3(...end);
      const part = tube(guest, color, 0, 0, 0, width, a.distanceTo(b), width);
      part.position.lerpVectors(a, b, 0.5);
      part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
    }
    ball(guest, jeans, 0, 0.56, 0, 0.45, 0.24, 0.36);
    ball(guest, coat, 0, 0.86, 0.065, 0.48, 0.73, 0.38).rotation.x = 0.19;
    ball(guest, "#842f26", 0, 1.117, 0.035, 0.45, 0.214, 0.39);
    const head = group(guest, 0, 1.304, 0.194);
    head.rotation.x = 0.46;
    ball(head, hair, 0, 0.012, -0.044, 0.367, 0.419, 0.354);
    ball(head, skin, 0, -0.028, 0.041, 0.309, 0.366, 0.319);
    ball(head, skin, 0, -0.055, 0.198, 0.054, 0.069, 0.049);
    ball(head, "#d88a1a", 0, 0.124, -0.043, 0.395, 0.325, 0.421);
    tube(head, "#ffb32e", 0, 0.078, -0.016, 0.409, 0.093, 0.429);
    for (const s of [-1, 1]) {
      ball(head, ink, s * 0.065, -0.025, 0.182, 0.028, 0.018, 0.019);
      ball(head, hair, s * 0.139, -0.072, -0.021, 0.093, 0.284, 0.193);
      const knee = [s * 0.14, 0.53, 0.402];
      limb(jeans, [s * 0.109, 0.56, 0], knee, 0.194);
      ball(guest, jeans, ...knee, 0.194, 0.194, 0.194);
      const foot = 0.34 + s * 0.081;
      limb(jeans, knee, [s * 0.143, 0.094, foot], 0.15);
      ball(guest, cream, s * 0.143, 0.086, foot + 0.056, 0.175, 0.168, 0.326);
      const elbow = [s * 0.255, 0.868, 0.207];
      limb(coat, [s * 0.17, 1.071, 0.097], elbow, 0.161);
      ball(guest, coat, ...elbow, 0.165, 0.165, 0.165);
      limb(coat, elbow, [s * 0.094, 0.986, 0.436], 0.131);
      ball(guest, skin, s * 0.069, 1.011, 0.453, 0.092, 0.114, 0.104);
    }
    const phone = group(guest, 0, 1.047, 0.469);
    phone.rotation.set(0.89, 0.68, 0, "YXZ");
    box(phone, ink, 0, 0, 0, 0.137, 0.237, 0.026);
    const screen = box(phone, new T.MeshBasicMaterial({ color: "#abffef" }), 0, 0, -0.015, 0.115, 0.202, 0.006);
    // Keep the lit display out of the street's weathered material.
    screen.getWorldPosition(bookingPoint);
    scene.attach(screen);
    screen.castShadow = false;
  }

  function guitarCase(street) {
    const bag = group(street, 4.26, 0.04, -2.82);
    bag.rotation.set(-0.29, 0.21, -0.105);
    const outline = new T.Shape();
    outline.moveTo(0, 0);
    outline.bezierCurveTo(0.38, 0, 0.414, 0.308, 0.255, 0.512);
    outline.bezierCurveTo(0.173, 0.633, 0.357, 0.799, 0.132, 0.922);
    outline.lineTo(0.11, 1.559);
    outline.quadraticCurveTo(0, 1.652, -0.11, 1.559);
    outline.lineTo(-0.132, 0.922);
    outline.bezierCurveTo(-0.357, 0.799, -0.173, 0.633, -0.255, 0.512);
    outline.bezierCurveTo(-0.414, 0.308, -0.38, 0, 0, 0);
    const shell = new T.ExtrudeGeometry(outline, { depth: 0.168, bevelThickness: 0.034, bevelSize: 0.031, bevelSegments: 3 });
    mesh(bag, shell, "#191f2b", 0, 0, -0.084, 1, 1, 1);
    mesh(bag, new T.ShapeGeometry(outline), "#b88652", 0, 0, 0.12, 1, 1, 1);
    mesh(bag, new T.ShapeGeometry(outline), "#303743", 0, 0.023, 0.123, 0.94, 0.97, 1);
    box(bag, "#1d2531", 0, 0.323, 0.147, 0.419, 0.309, 0.058);
    box(bag, "#9b764d", 0, 0.427, 0.18, 0.39, 0.014, 0.009);
    box(bag, cream, 0, 1.385, 0.128, 0.114, 0.061, 0.012);
    mesh(bag, new T.TorusGeometry(0.091, 0.017, 6, 16), ink, 0.269, 0.673, 0, 1, 1.52, 1);
  }

  function doorwayMist(origin) {
    const mist = group(scene, origin.x, origin.y, origin.z);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const haze = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    haze.addColorStop(0, "#fff");
    haze.addColorStop(0.5, "#ffffff65");
    haze.addColorStop(1, "#ffffff00");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, 128, 128);
    const map = new T.CanvasTexture(canvas);
    for (let i = 0; i < 12; i++) {
      mist.add(new T.Sprite(new T.SpriteMaterial({
        map, color: i % 2 ? "#e3ceff" : "#c88aff", depthWrite: false,
      })));
    }
    return (time) => {
      mist.visible = player.position.x < 4;
      if (!mist.visible) return;
      mist.children.forEach((puff, i) => {
        const age = (time / 5 + i / mist.children.length) % 1;
        const phase = i * 2.4 + age * 4;
        puff.position.set(
          age * 1.15 + (0.35 + age) * Math.sin(phase),
          age * (0.24 + 0.19 * Math.cos(phase)),
          age * 1.65,
        );
        puff.scale.set(0.86 + age * 1.8, 0.28 + age * 0.69, 1);
        puff.material.opacity = 0.39 * Math.sin(Math.PI * age);
      });
    };
  }
  let animateMist, tarotWindow;
  function tarotShop(facade) {
    const house = group(facade, 0.2, 0, 0);
    house.scale.set(0.9, 0.9, 1);
    animateMist = doorwayMist(house.localToWorld(new T.Vector3(-1.78, 0.21, 0.66)));
    tarotWindow = {
      corner: house.localToWorld(new T.Vector3(-0.92, 2.7, 0.36)),
      width: 3.4 * house.scale.x,
      height: 2.2 * house.scale.y,
    };
    const plum = "#352042", brass = "#e4ad61";
    box(house, plum, 0, 1.62, 0.14, 5.4, 3.24, 0.28);
    for (const x of [-2.56, -1, 2.56]) {
      box(house, "#593760", x, 1.5, 0.33, 0.18, 3, 0.2);
      for (const y of [0.22, 2.82])
        box(house, brass, x, y, 0.34, 0.25, 0.09, 0.24);
    }
    box(house, brass, -1.78, 1.41, 0.3, 1.27, 2.64, 0.05);
    box(house, "#522967", -1.78, 1.41, 0.34, 1.2, 2.59, 0.05);
    box(house, "#221433", -1.78, 1.91, 0.38, 0.96, 1.32, 0.05);
    sign(house, "☽", "#ffd784", -1.78, 1.91, 0.42, 0.95, 0.8);
    ball(house, brass, -1.35, 1.1, 0.45, 0.14, 0.14, 0.14);
    box(house, "#806879", -1.78, 0.08, 0.48, 1.48, 0.16, 0.74);
    box(house, brass, 0.78, 1.6, 0.31, 3.48, 2.28, 0.08);
    box(house, plum, 0.78, 0.44, 0.41, 3.58, 0.1, 0.42);
    box(house, brass, 0, 2.89, 0.36, 5.5, 0.07, 0.34);
    box(house, plum, 0, 3.18, 0.36, 5.5, 0.52, 0.34);
    sign(house, "✦   B U L L   T A R O T   ✦", "#ffdc94", 0, 3.18, 0.54, 3.86, 0.4);
  }
  function facade(p, x, color, shop, tarot = false) {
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
        if (y < 2 && (a === 0 || tarot)) continue;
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
    if (tarot) return tarotShop(house);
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
          if (a > 0 && side === -1) cafeMusician(seat);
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
  facade(street, -23, "#cf7053");
  facade(street, -17, "#e8ba66");
  facade(street, -5, "#ab4735");
  facade(street, 1, "#e9a23e", true);
  facade(street, 7, "#ca7250");
  facade(street, -11, "#a36379", false, true);
  box(street, "#1a4266", -2.66, 2.86, -3.18, 1.7, 0.34, 0.1);
  sign(street, "SKEPPSBRON", white, -2.66, 2.86, -3.12, 1.5, 0.255);
  guitarCase(street);
  // Parked bicycle on the opposite side of the café.
  {
    const bike = group(street, -2.18, 0, -2.86);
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
  box(street, "#b4ae9e", -7, -0.4, -11, 38, 0.7, 16);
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

  const handlers = [];
  function groundHandler(x) {
    const worker = group(scene, x, 0, -4.6);
    worker.rotation.y = 0.48;
    const navy = "#172941", skin = "#bb7149", orange = "#ff711b";
    const vest = new T.MeshStandardMaterial({ color: "#dcff30", emissive: "#8b9705" });
    contactShadow(worker, 0, 0, 1.45, 0.88);
    for (const s of [-1, 1]) {
      const leg = group(worker, s * 0.14, 0.92, 0);
      leg.rotation.z = s * 0.09;
      tube(leg, navy, 0, -0.36, 0, 0.25, 0.82, 0.27);
      tube(leg, white, 0, -0.58, 0, 0.26, 0.065, 0.28);
      ball(leg, ink, 0, -0.8, 0.06, 0.3, 0.24, 0.48);
    }
    tube(worker, vest, 0, 1.21, 0, 0.65, 0.73, 0.43);
    for (const y of [1, 1.15]) tube(worker, white, 0, y, 0, 0.66, 0.065, 0.44);
    box(worker, navy, 0, 1.22, 0.21, 0.065, 0.72, 0.02);
    const head = group(worker, 0, 1.84, 0);
    ball(head, skin, 0, 0, 0, 0.53, 0.6, 0.54);
    ball(head, navy, 0, 0.21, -0.02, 0.57, 0.29, 0.57);
    ball(head, navy, 0, 0.14, 0.25, 0.53, 0.06, 0.4);
    for (const s of [-1, 1]) {
      box(worker, white, s * 0.175, 1.36, 0.184, 0.069, 0.43, 0.03);
      ball(head, ink, s * 0.099, 0, 0.25, 0.044, 0.061, 0.026);
      ball(head, ink, s * 0.26, 0.02, 0, 0.15, 0.3, 0.25);
      ball(head, orange, s * 0.315, 0.02, 0, 0.1, 0.235, 0.19);
    }
    ball(head, white, 0, -0.117, 0.246, 0.13, 0.044, 0.018);
    const resting = group(worker, -0.34, 1.46, 0);
    resting.rotation.z = -0.16;
    ball(resting, navy, 0, -0.29, 0, 0.23, 0.8, 0.24);
    ball(resting, orange, 0, -0.69, 0, 0.19, 0.25, 0.2);
    const arm = group(worker, 0.31, 1.45, 0);
    ball(arm, navy, 0.18, 0.1, 0, 0.58, 0.23, 0.24).rotation.z = 0.52;
    const wave = group(arm, 0.36, 0.2, 0);
    tube(wave, navy, 0, 0.19, 0, 0.2, 0.41, 0.21);
    tube(wave, white, 0, 0.31, 0, 0.21, 0.06, 0.22);
    ball(wave, orange, 0, 0.52, 0, 0.24, 0.34, 0.15);
    ball(wave, orange, -0.117, 0.47, 0, 0.1, 0.18, 0.13).rotation.z = 0.55;
    handlers.push({ worker, wave, head });
  }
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
    const jets = parkJets(scene, offset, flybondi);
    groundHandler(offset + 26.4);
    for (const jet of jets) {
      const stand = group(apron, jet.position.x - offset, 0.014, jet.position.z);
      stand.rotation.y = jet.rotation.y;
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
    const terminalX = flybondi ? 16.6 : 15;
    box(apron, glass, terminalX, 2.2, -6, 8, 4.4, 3);
    for (let i = 0; i < 9; i++)
      box(apron, metal, terminalX - 4 + i, 2.2, -4.49, 0.08, 4.4, 0.1);
    box(apron, metal, terminalX, 3.2, -4.39, 8, 1, 0.1);
    sign(
      apron,
      flybondi ? "Flybondi" : "SAS Scandinavian Airlines",
      flybondi ? gold : white,
      terminalX,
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
  const skin = "#bc7956",
    denim = shirt(),
    pants = "#90764f";
  // Lathed cross-sections let the clothes taper and fold at the joints.
  function form(p, color, x, y, z, depth, profile, opening = 0, plaidWidth = 1.25) {
    const g = new T.LatheGeometry(
      profile.map(([height, r]) => new T.Vector2(r, height)),
      24, opening, 2 * (Math.PI - opening),
    );
    // Map by fabric length, so extra folds don't compress the checks.
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const [, , offset = 0] = profile[i % profile.length];
      position.setZ(i, position.getZ(i) + offset);
      if (color === denim)
        uv.setXY(i, uv.getX(i) * plaidWidth, position.getY(i) * 2.35);
    }
    if (profile.some((row) => row.length > 2)) g.computeVertexNormals();
    return mesh(p, g, color, x, y, z, 1, 1, depth);
  }
  form(torso, "#ded5bd", 0, 0, 0, 0.76, [
    [0.003, 0.195], [0.046, 0.208], [0.17, 0.192], [0.43, 0.218],
    [0.535, 0.214], [0.62, 0.162], [0.658, 0.089],
  ]);
  form(torso, denim, 0, 0, 0, 0.77, [
    [-0.089, 0.245], [-0.076, 0.25], [0.019, 0.237], [0.125, 0.222],
    [0.18, 0.213], [0.34, 0.226], [0.49, 0.249], [0.555, 0.251],
    [0.609, 0.213], [0.664, 0.106],
  ], 0.255, 3);
  form(torso, skin, 0, 0, 0, 1, [
    [0.58, 0.1], [0.704, 0.098], [0.765, 0.085, 0.014], [0.802, 0.078, 0.032],
  ]);
  // The folded collar rises at the nape and slopes down into the lapels.
  const jacketCollar = form(torso, denim, 0, 0.684, -0.009, 0.96, [
    [-0.066, 0.144], [-0.061, 0.157], [-0.048, 0.155],
    [0.033, 0.123], [0.043, 0.117], [0.044, 0.107],
    [0.031, 0.103], [-0.053, 0.107],
  ], 0.54, 1.48);
  jacketCollar.rotation.x = 0.35;
  for (const s of [-1, 1]) {
    const lapel = box(torso, denim, s * 0.092, 0.605, 0.123, 0.076, 0.163, 0.024);
    lapel.rotation.set(-0.65, s * 0.33, s * 0.4);
    const pocket = group(torso, s * 0.124, 0.37, 0.151);
    pocket.rotation.y = s * 0.46;
    box(pocket, denim, 0, 0, 0, 0.104, 0.122, 0.019);
    box(pocket, "#183437", 0, 0.047, 0.013, 0.11, 0.036, 0.014);
    ball(pocket, "#b0aa8e", 0, 0.045, 0.022, 0.014, 0.014, 0.008);
  }
  for (const [y, z] of [[0, 0.18], [0.123, 0.166], [0.245, 0.163], [0.37, 0.174], [0.493, 0.188]])
    ball(torso, "#988971", -0.071, y, z, 0.014, 0.014, 0.009);
  const head = group(torso, 0, 0.816, 0.045);
  head.name = "head";
  head.scale.setScalar(0.49);
  head.rotation.x = -0.072;
  form(head, skin, 0, 0, 0, 1.13, [
    [-0.27, 0.071, 0.113],
    [-0.21, 0.168, 0.05],
    [-0.147, 0.202, 0.023],
    [0.015, 0.24],
    [0.2, 0.233],
    [0.28, 0.1],
    [0.3, 0],
  ]);
  const beard = "#282423", hair = "#090a0c";
  form(head, beard, 0, 0, 0, 1.12, [
    [-0.29, 0.04, 0.13], [-0.262, 0.116, 0.105],
    [-0.194, 0.19, 0.052], [-0.122, 0.217, 0.008], [-0.061, 0.205],
  ]);
  ball(head, skin, 0, -0.139, 0.225, 0.235, 0.123, 0.092);
  ball(head, "#64382c", 0, -0.162, 0.27, 0.138, 0.019, 0.012);
  ball(head, hair, 0, 0.125, -0.086, 0.513, 0.507, 0.47);
  ball(head, hair, 0, 0.233, 0.03, 0.517, 0.27, 0.509);
  // Swept crown with a shorter taper at the temples.
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 0.037;
    const lock = ball(head, [hair, "#17191c", "#101114"][i % 3],
      x, 0.322 - 1.52 * x * x + 0.016 * Math.sin(i * 5), 0.081 - x * x,
      0.109, 0.143, 0.448 - 2 * x * x);
    lock.rotation.set(-0.23, 0.32 - x, 0.23);
  }
  box(head, ink, 0, 0.039, 0.285, 0.095, 0.017, 0.024);
  ball(head, skin, 0, -0.038, 0.272, 0.078, 0.153, 0.103).rotation.x = -0.29;
  const limbs = [];
  // Tilt the creases around each leg rather than stacking level rings.
  function trouser(parent, depth, profile, side) {
    const { geometry } = form(parent, pants, 0, 0, 0, depth, profile);
    const { position } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) * side, y = position.getY(i), z = position.getZ(i);
      const tilt = 0.21 * Math.sin(29 * y + side);
      position.setY(i, y + x * tilt + z * 0.13 * Math.cos(23 * y));
    }
    geometry.computeVertexNormals();
  }
  for (const s of [-1, 1]) {
    ball(head, skin, 0.237 * s, -0.018, 0, 0.083, 0.141, 0.085);
    const temple = group(head, s * 0.224, 0.104, 0.045);
    temple.rotation.x = 0.24;
    ball(temple, hair, 0, 0, 0, 0.071, 0.21, 0.133);
    ball(temple, "#85888a", s * 0.034, 0, 0.012, 0.008, 0.095, 0.009);
    ball(temple, "#64676a", s * 0.034, 0.013, -0.011, 0.007, 0.067, 0.008);
    ball(head, beard, 0.209 * s, -0.051, 0.069, 0.048, 0.193, 0.069);
    ball(head, beard, 0.051 * s, -0.119, 0.264, 0.121, 0.04, 0.025).rotation.z = -s * 0.25;
    ball(head, hair, 0.112 * s, 0.087, 0.233, 0.169, 0.035, 0.04).rotation.y = s * 0.44;
    ball(
      head,
      "#142129",
      0.121 * s, 0.011, 0.258, 0.204, 0.122, 0.046,
    ).rotation.y = 0.39 * s;
    box(head, ink, 0.221 * s, 0.035, 0.118, 0.018, 0.019, 0.224).rotation.y = -s * 0.14;
    ball(head, "#58676b", 0.095 * s, 0.037, 0.288, 0.064, 0.012, 0.01).rotation.y = s * 0.39;
    const leg = group(player, 0.107 * s, 0.966, 0);
    trouser(leg, 1.17, [
      [-0.489, 0.073],
      [-0.435, 0.099],
      [-0.392, 0.092],
      [-0.373, 0.104],
      [-0.355, 0.098],
      [-0.324, 0.108],
      [-0.11, 0.119],
      [0, 0.12],
      [0.072, 0.04],
    ], s);
    const cargo = group(leg, s * 0.111, -0.216, 0.009);
    box(cargo, "#826842", 0, 0, 0, 0.042, 0.178, 0.157);
    box(cargo, "#a78b60", 0, 0.067, 0, 0.055, 0.054, 0.166);
    ball(cargo, "#554431", s * 0.028, 0.055, 0, 0.009, 0.017, 0.017);
    const knee = group(leg, 0, -0.438, 0);
    trouser(knee, 1.08, [
      [-0.345, 0.074],
      [-0.329, 0.099],
      [-0.311, 0.101],
      [-0.294, 0.084],
      [-0.266, 0.094],
      [-0.249, 0.08],
      [-0.14, 0.095],
      [-0.09, 0.092],
      [-0.065, 0.101],
      [-0.046, 0.09],
      [-0.027, 0.105],
      [0.018, 0.097],
      [0.074, 0.04],
    ], s);
    const boot = group(knee, 0, -0.412, 0);
    form(boot, "#553725", 0, 0, 0, 1.08, [
      [-0.082, 0.084], [0.036, 0.086], [0.081, 0.078], [0.118, 0.079],
    ]);
    ball(boot, "#5f3c26", 0, 0.023, 0.075, 0.147, 0.128, 0.17).rotation.x = 0.47;
    ball(boot, "#69472f", 0, -0.025, 0.061, 0.183, 0.146, 0.333);
    tube(boot, "#32281e", 0, -0.094, 0.061, 0.195, 0.041, 0.353);
    tube(boot, "#916a46", 0, -0.071, 0.061, 0.192, 0.011, 0.35);
    for (let i = 0; i < 3; i++)
      box(
        boot,
        "#a78153",
        0,
        0.079 - i * 0.014,
        0.096 + i * 0.024,
        0.104,
        0.011,
        0.011,
      );
    const arm = group(torso, s * 0.26, 0.536, 0);
    arm.scale.set(0.84, 1, 0.84);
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
    tube(elbow, "#102429", 0, -0.297, 0, 0.16, 0.044, 0.177);
    ball(elbow, skin, 0, -0.36, 0, 0.105, 0.165, 0.13);
    for (let i = 0; i < 4; i++)
      ball(elbow, skin, 0, -0.43, (i - 1.5) * 0.029, 0.053, 0.109 - 0.009 * Math.abs(i - 2), 0.034).rotation.z = -s * 0.24;
    ball(elbow, skin, -0.05 * s, -0.36, 0.055, 0.06, 0.104, 0.062);
    if (s === 1) {
      const reel = group(elbow, 0, -0.445, 0.06);
      reel.name = "leash";
      ball(reel, ink, 0, 0, 0, 0.1, 0.17, 0.188);
      tube(reel, "#b34319", 0, -0.016, 0, 0.107, 0.097, 0.113).rotation.z = Math.PI / 2;
    }
    limbs.push({ s, arm, leg, knee, boot, elbow });
  }
  const dog = group(scene);
  dog.scale.setScalar(0.77);
  contactShadow(dog, 0, 0, 0.92, 1.47);
  ball(dog, white, 0, 0.42, 0, 0.45, 0.49, 0.92);
  ball(dog, white, 0, 0.451, 0.269, 0.442, 0.536, 0.435);
  const collar = group(dog, 0, 0.567, 0.32);
  collar.rotation.x = 0.69;
  tube(collar, "#22586a", 0, 0, 0, 0.45, 0.097, 0.5);
  for (const side of [-1, 1])
    tube(collar, "#153943", 0, side * 0.045, 0, 0.454, 0.015, 0.504);
  const clip = mesh(collar, new T.TorusGeometry(0.047, 0.012, 8, 24), gold,
    0, 0.025, -0.266, 1, 1, 1);
  clip.rotation.y = Math.PI / 2;
  const tag = group(dog, 0, 0.49, 0.497);
  const checks = checkerTie();
  box(tag, checks, 0, -0.117, 0, 0.119, 0.217, 0.023);
  box(tag, checks, 0, -0.224, 0, 0.084, 0.084, 0.022).rotation.z = Math.PI / 4;
  ball(tag, gold, 0, 0, 0, 0.091, 0.082, 0.055);
  const muzzle = group(dog, 0, 0.709, 0.367);
  ball(muzzle, white, 0, -0.03, 0, 0.375, 0.427, 0.36);
  tube(muzzle, "#b48c36", 0, -0.086, 0.02, 0.39, 0.047, 0.394).rotation.x = 0.68;
  // Continuous convex bridge from the terrier's forehead to its nose.
  form(muzzle, white, 0, 0, 0, 1.1, [
    [-0.112, 0.05], [-0.025, 0.159], [0.085, 0.191], [0.171, 0.177, 0.009],
    [0.253, 0.145, 0.031], [0.351, 0.104, 0.074], [0.408, 0.078, 0.104], [0.438, 0.041, 0.116],
  ]).rotation.x = Math.PI / 2;
  ball(muzzle, ink, 0, -0.12, 0.431, 0.117, 0.077, 0.061);
  ball(muzzle, "#532728", 0, -0.158, 0.291, 0.218, 0.072, 0.237).rotation.x = 0.28;
  ball(muzzle, white, 0, -0.191, 0.29, 0.194, 0.07, 0.203).rotation.x = 0.24;
  ball(muzzle, "#c86c73", 0, -0.21, 0.386, 0.088, 0.046, 0.124).rotation.x = 0.55;
  const paws = [];
  for (const s of [-1, 1]) {
    tip(muzzle, white, s * 0.148, 0.221, 0, 0.177, 0.315, 0.108).rotation.z =
      -s * 0.29;
    tip(
      muzzle,
      "#d29080",
      s * 0.151,
      0.222,
      0.024,
      0.103,
      0.21,
      0.068,
    ).rotation.z = -s * 0.29;
    ball(muzzle, ink, s * 0.14, 0.052, 0.201, 0.051, 0.031, 0.045).rotation.z = s * 0.31;
    for (const t of [-1, 1]) {
      const paw = group(dog, s * 0.14, 0.39, t * 0.265);
      ball(paw, white, 0, -0.053, 0, 0.169, 0.327, 0.21);
      tube(paw, white, 0, -0.212, 0, 0.093, 0.255, 0.093);
      ball(paw, white, 0, -0.34, 0.024, 0.122, 0.1, 0.142);
      for (let i = -1; i <= 1; i++)
        ball(paw, white, i * 0.037, -0.359, 0.08, 0.045, 0.062, 0.089);
      paws.push({ paw, phase: s * t });
    }
  }
  const tail = group(dog, 0, 0.51, -0.36);
  tip(tail, white, 0, 0.058, -0.18, 0.103, 0.47, 0.1).rotation.x = -1.26;
  const cord = tube(scene, ink, 0, 0, 0, 0.015, 1, 0.015);
  const up = new T.Vector3(0, 1, 0);
  const from = new T.Vector3(), to = new T.Vector3();
  let traffic;
  function advanceTraffic(dt, velocity, nextPosition) {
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
      traffic.update(dt, player.position, dog.position, velocity);
      return traffic.canEnter(nextPosition);
    }
    return true;
  }
  function pose(time, step, pace) {
    for (const { wave, head } of handlers) {
      wave.rotation.z = -0.15 + 0.53 * Math.sin(time * 6);
      head.rotation.z = 0.09 * Math.sin(time * 3);
    }
    waves(time);
    animateMist(time);
    boat.position.y = -0.71 + 0.048 * Math.sin(1.47 * time);
    boat.rotation.z = 0.024 * Math.cos(1.64 * time);
    boat.rotation.x = 0.042 * Math.sin(time);
    // Keep a relaxed stagger when coming to a stop.
    const swing = Math.sin(step) * pace + 0.23 * (1 - pace);
    torso.position.y =
      0.97 - Math.abs(swing) * 0.037 + Math.sin(time * 3) * 0.006;
    torso.rotation.x = 0.035 + pace * 0.042;
    torso.rotation.y = swing * 0.085;
    head.rotation.y = 0.109 * Math.sin(time * 1.8) - torso.rotation.y;
    for (const { arm, leg, s, knee, boot, elbow } of limbs) {
      arm.rotation.x = s * swing * (s === 1 ? 0.13 : 0.33) + 0.06;
      arm.rotation.z = s * (s === 1 ? 0.165 : 0.126);
      elbow.rotation.x =
        -0.3 - (s === 1 ? 0.22 : 0) - Math.max(0, -s * swing) * 0.21;
      leg.rotation.x = -s * swing * 0.397 - 0.088;
      const lift = Math.max(0, s * Math.cos(step)) * pace;
      knee.rotation.x = 0.164 + lift * 0.71;
      const pitch = leg.rotation.x + knee.rotation.x;
      boot.rotation.x = -pitch + 0.25 * lift + 0.105 * Math.max(0, -s * swing);
      leg.position.y = 0.966 - 0.066 * swing * swing;
      leg.rotation.y = s * 0.086 * (1 - pace);
    }
    for (const { paw, phase } of paws)
      paw.rotation.x = phase * Math.sin(step * 1.65) * pace * 0.64;
    tail.rotation.y = 0.72 * Math.sin(time * 10);
    muzzle.rotation.z = 0.085 * Math.sin(time * 3);
    tag.rotation.z = 0.19 * Math.sin(step * 1.65) * pace;
    limbs[1].elbow.localToWorld(from.set(0, -0.444, 0.132));
    clip.localToWorld(to.set(0.047, 0, 0));
    cord.position.lerpVectors(from, to, 0.5);
    cord.scale.y = to.distanceTo(from);
    cord.quaternion.setFromUnitVectors(up, to.sub(from).normalize());
  }
  return { player, dog, boat, handlers, pose, advanceTraffic, bookingPoint, tarotWindow };
}
