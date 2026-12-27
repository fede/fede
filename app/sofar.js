import * as T from "three";
import { contactShadow } from "./materials";

export function sofarRoom(engineer) {
  const scene = new T.Scene();
  scene.background = new T.Color("#291b29");
  const camera = new T.OrthographicCamera();
  camera.position.set(3.5, 9, 17);
  camera.lookAt(0, 1.22, 0);
  scene.add(new T.HemisphereLight("#fff2db", "#de9780", 1.45));
  const light = new T.PointLight("#ffce87", 42, 10);
  light.position.set(-1, 3.6, 0);
  scene.add(light);

  const cube = new T.BoxGeometry();
  const sphere = new T.SphereGeometry(0.5, 16, 12);
  const materials = new Map();
  const bulb = new T.MeshBasicMaterial({ color: "#fff1ac" });
  const ink = "#261925", oak = "#9b5537", ivory = "#fff0c9";
  function group(parent, x, y, z) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function shape(parent, color, x, y, z, w, h, d, geometry = cube) {
    if (!materials.has(color))
      materials.set(color, color.isMaterial ? color : new T.MeshStandardMaterial({ color }));
    const mesh = new T.Mesh(geometry, materials.get(color));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const oval = (...args) => shape(...args, sphere);
  function bar(parent, color, a, b, width) {
    const start = new T.Vector3(...a);
    const end = new T.Vector3(...b);
    const mesh = shape(parent, color, 0, 0, 0, width, width, start.distanceTo(end));
    mesh.position.lerpVectors(start, end, 0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), end.sub(start).normalize());
    return mesh;
  }

  // Cutaway apartment, with a night view behind the band.
  shape(scene, "#673833", 0, -0.21, 0, 9, 0.36, 7);
  for (let i = 0; i < 20; i++)
    shape(scene, i % 2 ? "#bb7349" : "#c37d50", 0, -0.035, -3.325 + i * 0.35, 9, 0.07, 0.342);
  shape(scene, "#275157", 0, 2.2, -3.5, 9, 4.4, 0.16);
  shape(scene, "#386566", -4.42, 2.2, 0, 0.16, 4.4, 7);
  shape(scene, oak, 0, 0.12, -3.38, 9, 0.24, 0.12);
  shape(scene, "#192847", 0, 2.24, -3.39, 3.2, 2.35, 0.06);
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.35, y = 1.45 + 0.22 * Math.sin(i * 8);
    shape(scene, "#10172f", x, (y + 1.16) / 2, -3.34, 0.35, y - 0.96, 0.04);
    oval(scene, bulb, x, y, -3.31, 0.06, 0.09, 0.03);
  }
  for (const x of [-1.6, 0, 1.6]) shape(scene, ivory, x, 2.24, -3.28, 0.09, 2.4, 0.12);
  for (const y of [1.06, 2.42, 3.42]) shape(scene, ivory, 0, y, -3.28, 3.32, 0.09, 0.15);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      oval(scene, "#a64432", side * (1.51 + i * 0.125), 2.06, -3.15, 0.24, 3.4, 0.29);
    const x = side * 3.13;
    shape(scene, oak, x, 2.42, -3.34, 1.15, 1.48, 0.12);
    shape(scene, ivory, x, 2.42, -3.26, 1.03, 1.36, 0.06);
    oval(scene, "#df6c39", x, 2.58, -3.2, 0.54, 0.54, 0.04);
    for (let j = 0; j < 3; j++) shape(scene, "#337071", x, 2.24 - j * 0.12, -3.16, 0.8, 0.08, 0.04);
  }
  const cord = (x) => [x, 4.16 - 0.48 * Math.abs(Math.sin(x * Math.PI / 4.4)), -2.92];
  for (let i = -12; i < 12; i++) {
    const x = i * 0.36;
    bar(scene, ink, cord(x), cord(x + 0.36), 0.024);
    oval(scene, bulb, x, cord(x)[1] - 0.07, -2.92, 0.115, 0.16, 0.115);
  }
  // Sofa, reading lamp and potted palms.
  for (let i = -1; i <= 1; i++) {
    oval(scene, "#cc762c", -3.72, 0.35, 0.64 + i, 1.55, 0.72, 1.45);
    oval(scene, "#dc8736", -4.02, 0.85, 0.64 + i, 0.75, 1.35, 1.45);
  }
  for (const z of [-0.9, 2.2]) oval(scene, "#bf5924", -3.72, 0.54, z, 1.45, 1, 0.44);
  shape(scene, oak, 3.7, 1.12, -1.95, 0.06, 2.24, 0.06);
  shape(scene, bulb, 3.7, 2.15, -1.95, 1, 1, 1, new T.CylinderGeometry(0.31, 0.5, 0.56, 20));
  for (const [x, z] of [[-3.75, -2.1], [3.94, -0.79]]) {
    shape(scene, "#bf6345", x, 0.36, z, 1, 1, 1, new T.CylinderGeometry(0.39, 0.28, 0.72));
    for (let i = 0; i < 10; i++) {
      const leaf = group(scene, x, 0.58, z);
      leaf.rotation.y = i * 2.4;
      oval(leaf, i % 2 ? "#408851" : "#6ca549", 0.27, 0.54, 0, 0.32, 1.42, 0.17).rotation.z = -0.22 - i * 0.08;
    }
  }
  for (const [i, color] of ["#732b38", "#efb464", "#863244", "#cf7348", "#a93b42"].entries())
    shape(scene, color, 0, 0.012 + i * 0.006, 0.05, 5.96 - i * 0.17, 0.02, 5.94 - i * 0.17);
  for (let i = -6; i <= 6; i++)
    for (const s of [-1, 1])
      shape(scene, "#ffcc83", s * 2.72, 0.05, i * 0.41, 0.16, 0.012, 0.16).rotation.y = Math.PI / 4;

  const shadows = group(scene, 0, 0.03, 0);
  const heads = [];
  const tones = ["#da895d", "#ffbc8c", "#935038", "#e8a075"];
  function person(x, z, shirt, index, seated = false) {
    const body = group(scene, x, seated ? 0.25 : 0.93, z);
    const skin = tones[index % tones.length];
    const hair = [ink, "#603125", "#291722", "#df913f", "#8e4023"][index % 5];
    contactShadow(shadows, x, z, 1.46, 1.1);
    if (seated) body.rotation.y = Math.PI + x * 0.32;
    for (const s of [-1, 1]) {
      if (seated) {
        oval(body, "#253451", s * 0.21, -0.05, 0.23, 0.57, 0.31, 0.48);
        oval(body, shirt, s * 0.31, 0.28, 0.08, 0.19, 0.54, 0.24).rotation.x = -0.42;
      } else {
        shape(body, "#232335", s * 0.16, -0.4, 0, 0.25, 0.84, 0.29);
        oval(body, ivory, s * 0.16, -0.79, 0.065, 0.27, 0.19, 0.45);
      }
    }
    oval(body, shirt, 0, 0.28, 0, 0.72, 0.9, 0.5);
    const head = group(body, 0, 0.93, 0);
    heads.push(head);
    oval(head, skin, 0, 0, 0, 0.6, 0.66, 0.59);
    oval(head, hair, 0, 0.16, -0.06, 0.67, 0.46, 0.66);
    oval(head, hair, 0, -0.02, -0.18, 0.64, index % 3 ? 0.48 : 1.1, 0.4);
    if (index % 4 === 1) oval(head, hair, 0, 0.38, -0.16, 0.34, 0.34, 0.34);
    for (const s of [-1, 1]) oval(head, ink, s * 0.115, 0, 0.276, 0.05, 0.07, 0.035);
    return body;
  }
  const shirts = ["#268284", "#f4b334", "#b34738", "#e4b28b", "#475b98", "#629551"];
  let index = 0;
  for (const [z, count] of [[0.35, 4], [1.51, 5], [2.61, 4]])
    for (let i = 0; i < count; i++) {
      person((i - (count - 1) / 2) * 1.06, z, shirts[index % shirts.length], index, true);
      index++;
    }

  const guitar = person(-1.85, -1.77, "#428c83", 0);
  const singer = person(0, -1.44, "#ffd056", 1);
  const keys = person(1.82, -1.91, "#ed7550", 2);
  const arm = (body, s) => group(body, s * 0.29, 0.53, 0.04);
  function sleeve(parent, end, skin, color) {
    bar(parent, color, [0, 0, 0], end, 0.18);
    oval(parent, skin, ...end, 0.2, 0.2, 0.2);
  }
  const instrument = group(guitar, 0, 0.2, 0.36);
  instrument.rotation.z = 0.31;
  for (const [x, size] of [[-0.22, 0.76], [0.13, 0.59]])
    oval(instrument, "#f49c3e", x, 0, 0, size, size, 0.25);
  oval(instrument, ink, 0.02, 0, 0.125, 0.23, 0.23, 0.02);
  shape(instrument, oak, 0.62, 0, 0, 1, 0.13, 0.12);
  shape(instrument, "#e18534", 1.12, 0, 0, 0.28, 0.21, 0.14);
  for (const y of [-0.04, 0, 0.04]) shape(instrument, ivory, 0.38, y, 0.14, 1.35, 0.01, 0.01);
  sleeve(arm(guitar, 1), [0.32, -0.21, 0.3], tones[0], "#428c83");
  const strum = arm(guitar, -1);
  sleeve(strum, [0.14, -0.34, 0.51], tones[0], "#428c83");
  shape(singer, ink, 0, -0.05, 0.48, 0.038, 1.8, 0.038);
  oval(singer, ink, 0, 0.84, 0.44, 0.16, 0.16, 0.33);
  sleeve(arm(singer, -1), [0.26, 0.18, 0.41], tones[1], "#ffd056");
  sleeve(arm(singer, 1), [0.14, -0.52, 0.14], tones[1], "#ffd056");
  shape(keys, ink, 0, 0.05, 0.49, 1.7, 0.2, 0.5);
  const hands = [-1, 1].map((s) => {
    bar(keys, ink, [s * 0.57, -0.88, 0.49], [-s * 0.57, 0, 0.49], 0.06);
    const hand = arm(keys, s);
    sleeve(hand, [0, -0.31, 0.43], tones[2], "#ed7550");
    return hand;
  });
  for (let i = -10; i <= 10; i++) {
    shape(keys, ivory, i * 0.076, 0.16, 0.5, 0.072, 0.04, 0.42);
    if (![2, 6].includes((i + 10) % 7)) shape(keys, ink, i * 0.076 + 0.038, 0.2, 0.59, 0.04, 0.05, 0.21);
  }

  // Fede mixes from the aisle, holding the tablet in his left hand.
  scene.add(engineer);
  engineer.position.set(3.42, 0, 1.52);
  engineer.rotation.y = -1.32;
  engineer.scale.setScalar(1.22);
  engineer.getObjectByName("leash").visible = false;
  const head = engineer.getObjectByName("head");
  shape(head, ink, 0, 0.04, -0.02, 1, 1, 1,
    new T.TorusGeometry(0.35, 0.041, 8, 32, Math.PI)).scale.y = 1.22;
  for (const s of [-1, 1]) {
    oval(head, ink, s * 0.32, 0.02, 0, 0.19, 0.31, 0.28);
    oval(head, "#ffb632", s * 0.39, 0.02, 0, 0.07, 0.21, 0.19);
    engineer.getObjectByName(`arm${s}`).rotation.set(-0.55, 0, 0);
    engineer.getObjectByName(`elbow${s}`).rotation.x = -1.07;
  }
  const mixingArm = engineer.getObjectByName("arm1");
  const tablet = group(engineer.getObjectByName("torso"), 0, 0.34, 0.56);
  tablet.rotation.x = -0.52;
  shape(tablet, "#9198a3", 0, 0, 0, 0.66, 0.034, 0.46);
  shape(tablet, "#0c1629", 0, 0.018, 0, 0.65, 0.008, 0.45);
  const green = new T.MeshBasicMaterial({ color: "#5fffb2" });
  const blue = new T.MeshBasicMaterial({ color: "#37afff" });
  const meters = [];
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.084;
    shape(tablet, i === 6 ? bulb : blue, x, 0.024, 0.17, 0.062, 0.005, 0.038);
    shape(tablet, "#637085", x, 0.024, -0.08, 0.012, 0.005, 0.18);
    shape(tablet, ivory, x, 0.03, -0.08 + Math.sin(i * 4) * 0.06, 0.048, 0.012, 0.03);
    meters.push(shape(tablet, green, x, 0.025, 0.08, 0.029, 0.006, 0.1));
  }

  function play(time, aspect) {
    camera.top = Math.max(4.5, 3.6 / aspect);
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    const beat = time * Math.PI * 3;
    head.rotation.x = 0.42 + 0.08 * Math.sin(beat / 2);
    mixingArm.rotation.y = -0.22 + 0.14 * Math.cos(time * 2);
    mixingArm.rotation.x = -0.71 + 0.075 * Math.sin(time * 4);
    meters.forEach((meter, i) => {
      meter.scale.z = 0.08 + 0.05 * Math.sin(beat + i * 4);
      meter.position.z = 0.02 + meter.scale.z / 2;
    });
    heads.forEach((head, i) => {
      head.rotation.x = 0.09 * Math.sin(beat + i * 0.32);
      head.rotation.z = 0.1 * Math.sin(beat / 4 + i);
    });
    singer.rotation.z = 0.055 * Math.sin(beat / 2);
    strum.rotation.x = 0.26 * Math.sin(beat * 2);
    hands.forEach((hand, i) => (hand.rotation.x = 0.1 * Math.sin(beat * 2 + i * Math.PI)));
  }
  return { scene, camera, play };
}
