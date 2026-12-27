import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, House, Plane } from "lucide-react";
import { timer } from "d3-timer";
import * as T from "three";
import { makeWorld } from "./diorama";
import { klarnaRoom, roomX, threshold, roomEnd } from "./klarna";
import { cityStart, plazaX } from "./buenos-aires";

export const stops = [
  {
    name: "Stockholm, Sweden",
    label: "Stockholm",
    x: 0,
    from: -Infinity,
    icon: House,
  },
  {
    name: "SAS Scandinavian Airlines",
    label: "SAS",
    x: 23,
    from: 12,
    icon: Plane,
  },
  { name: "Klarna", label: "Klarna", x: roomX - 0.6, from: threshold },
  { name: "Flybondi", label: "Flybondi", x: 79, from: roomEnd, icon: Plane },
  { name: "Buenos Aires", label: "Buenos Aires", x: plazaX, from: cityStart },
];
const inRoom = (x) => x >= threshold && x < roomEnd;

const keys = {
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  arrowup: [0, -1],
  arrowdown: [0, 1],
  arrowleft: [-1, 0],
  arrowright: [1, 0],
};
const clamp = T.MathUtils.clamp;
const ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
function walk(root, onTravel) {
  const renderer = new T.WebGLRenderer({ antialias: true });
  const canvas = renderer.domElement;
  root.prepend(canvas);
  const scene = new T.Scene();
  scene.background = new T.Color("#91cbdb");
  const camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 110);
  const sun = new T.DirectionalLight("#ffe6be", 2.8);
  sun.position.set(-9, 18, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 1.4;
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    far: 65,
  });
  sun.shadow.normalBias = 0.022;
  sun.shadow.needsUpdate = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  scene.add(sun, sun.target, new T.HemisphereLight("#e0ecff", "#cebcae", 1.53));
  const { player, dog, pose } = makeWorld(scene);
  const destination = root.querySelector(".destination");
  const next = root.querySelector(".next-stop");
  let room;
  const greeting = root.querySelector(".greeting");
  const route = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
    new T.LineDashedMaterial({
      color: 0xffffff,
      dashSize: 0.13,
      gapSize: 0.13,
    }),
  );
  route.frustumCulled = false;
  route.computeLineDistances();
  scene.add(route);
  const ring = new T.Mesh(
    new T.RingGeometry(0.18, 0.24, 32),
    new T.MeshBasicMaterial({ color: 0xffda4a }),
  );
  ring.rotation.x = -Math.PI / 2;
  scene.add(ring);
  let w, h;
  const resize = new ResizeObserver(() => {
    w = root.clientWidth;
    h = root.clientHeight;
    const span = clamp((16 * h) / w, 8.6, 13.5);
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.right = (span * w) / h / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(w, h);
  });
  resize.observe(root);
  const pressed = new Set();
  const pos = player.position;
  player.rotation.y = 1.08;
  dog.rotation.y = 1.08;
  dog.position.set(1.26, 0, 0.32);
  let target = null,
    stop = 0,
    auto = false,
    last = 0,
    step = 0,
    pace = 0;
  const direction = new T.Vector3();
  const exit = new T.Vector3(5, 0.05, 0.28);
  function start() {
    greeting.hidden = true;
  }
  function travel(index) {
    start();
    auto = true;
    destination.classList.add("walking");
    next.hidden = true;
    target = new T.Vector3(
      stops[index].x,
      0,
      stops[index].x === plazaX ? 1.5 : index === 2 ? 0.26 : 0,
    );
  }
  function go() {
    travel(stop === 0 ? 1 : stop - 1);
  }
  function enter() {
    travel(stop + 1);
  }
  next.addEventListener("click", enter);
  destination.addEventListener("click", go);
  function click(event) {
    const ray = new T.Raycaster();
    ray.setFromCamera(
      { x: (event.clientX / w) * 2 - 1, y: 1 - (event.clientY / h) * 2 },
      camera,
    );
    const hit = ray.ray.intersectPlane(ground, new T.Vector3());
    if (!hit) return;
    if (hit.distanceTo(exit) < 0.7) return go();
    start();
    auto = false;
    target = hit;
    constrain(target);
  }
  canvas.addEventListener("click", click);
  function key(event) {
    const code = event.key.toLowerCase();
    if (!Object.hasOwn(keys, code)) return;
    if (event.type === "keyup") {
      pressed.delete(code);
      return;
    }
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      document.querySelector("dialog[open]")
    )
      return;
    event.preventDefault();
    start();
    auto = false;
    target = null;
    pressed.add(code);
  }
  function clear() {
    pressed.clear();
  }
  window.addEventListener("keydown", key);
  window.addEventListener("keyup", key);
  window.addEventListener("blur", clear);
  function constrain(v) {
    v.x = clamp(v.x, -8, plazaX + 4.7);
    v.z = clamp(
      v.z,
      v.x >= cityStart ? 0 : inRoom(v.x) ? -0.06 : -1.45,
      v.x < 13 ? 1.7 : 3.9,
    );
  }
  function project(v, element, padding) {
    const point = v.clone().project(camera);
    element.style.left = `${clamp(((point.x + 1) * w) / 2, padding, w - padding)}px`;
    element.style.top = `${clamp(((1 - point.y) * h) / 2, 145, h - 100)}px`;
  }
  function turn(model, angle, f) {
    const delta = angle - model.rotation.y;
    model.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * f;
  }
  const loop = timer(() => {
    if (!w) return;
    const ms = performance.now();
    const dt = Math.min((ms - last) / 1000, 0.5);
    last = ms;
    if (document.querySelector("dialog[open]")) {
      clear();
      return;
    }
    direction.set(0, 0, 0);
    if (target) direction.subVectors(target, pos).setY(0);
    else {
      pressed.forEach((k) => {
        const [a, b] = keys[k];
        const slope = inRoom(pos.x) || pos.x >= cityStart ? 0.19 : 0.62;
        direction.x += a + slope * b;
        direction.z += b - slope * a;
      });
    }
    const moving = direction.length() > 0.015;
    if (moving) {
      const distance = Math.min(direction.length(), dt * (auto ? 4.3 : 3));
      direction.normalize();
      pos.addScaledVector(direction, distance);
      constrain(pos);
      turn(
        player,
        Math.atan2(direction.x, direction.z),
        1 - Math.exp(-15 * dt),
      );
      step += distance * 4.6;
    } else {
      target = null;
      auto = false;
    }
    pace += ((moving ? 1 : 0) - pace) * (1 - Math.exp(-15 * dt));
    const angle = player.rotation.y;
    const companion = pos
      .clone()
      .add(
        new T.Vector3(
          Math.sin(angle) * 0.87 + Math.cos(angle) * 0.92,
          0,
          Math.cos(angle) * 0.87 - Math.sin(angle) * 0.92,
        ),
      );
    companion.z = clamp(
      companion.z,
      companion.x >= cityStart ? -0.39 : inRoom(companion.x) ? -0.05 : -1.86,
      pos.x < 13 ? 2 : 4.5,
    );
    dog.position.lerp(companion, 1 - Math.exp(-9 * dt));
    turn(dog, angle, 1 - Math.exp(-9 * dt));
    const plaza = T.MathUtils.smoothstep(pos.x, plazaX - 5.7, plazaX - 5.3);
    pos.y = dog.position.y = 0.068 * plaza;
    pose(ms / 1000, step, pace);
    if (!room && pos.x > 25) {
      room = klarnaRoom();
      scene.add(room);
    }
    const current = stops.findLastIndex((place) => pos.x >= place.from);
    if (stop !== current) {
      stop = current;
      onTravel(stop);
    }
    const reveal = T.MathUtils.smoothstep(pos.x, 10, 22);
    const wide = T.MathUtils.smoothstep(w / h, 0.58, 1.38);
    const entry =
      T.MathUtils.smoothstep(pos.x, 38, roomX - 1) *
      (1 - T.MathUtils.smoothstep(pos.x, roomX + 3, 78));
    sun.intensity = 2.8 - entry * 1.58;
    const arrival = T.MathUtils.smoothstep(pos.x, cityStart - 5, plazaX - 1);
    const baseZoom = T.MathUtils.lerp(
      1 - reveal * (0.29 + 0.09 * wide),
      1.02,
      entry,
    );
    const zoom = T.MathUtils.lerp(baseZoom, (camera.top * 2) / 16.9, arrival);
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    const focus = pos
      .clone()
      .add(
        new T.Vector3(
          0.7 + reveal * (3.05 * wide - 2.1),
          0.72 + reveal * wide * 0.79,
          -reveal * (5.4 + 3.25 * wide),
        ),
      );
    focus.lerp(new T.Vector3(pos.x + 0.45, 1.22, -2.03 + pos.z * 0.32), entry);
    focus.lerp(new T.Vector3(pos.x + 0.4, 2.4, -2.55), arrival);
    camera.position
      .copy(focus)
      .add(
        new T.Vector3(
          12.4 - 8.6 * (entry + arrival),
          17 - 7 * entry - 4 * arrival,
          20,
        ),
      );
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    sun.target.position.copy(pos);
    sun.position.set(pos.x - 9, 18, pos.z + 11);
    sun.shadow.autoUpdate = moving || pace > 0.01;
    exit.set(stop === 0 ? pos.x + 5 : pos.x - 5, pos.y + 0.05, 0.28);
    destination.classList.toggle("walking", auto);
    next.hidden = stop === 0 || stop === stops.length - 1 || auto;
    if (!next.hidden) project(new T.Vector3(pos.x + 6, 0.05, 2.1), next, 98);
    project(exit, destination, 90);
    project(pos.clone().add(new T.Vector3(0, 2.34, 0)), greeting, 45);
    ring.visible = !!target && !auto;
    if (ring.visible)
      ring.position.set(
        target.x,
        target.x > plazaX - 5.6 ? 0.118 : 0.05,
        target.z,
      );
    route.visible = !target && !moving;
    if (
      route.visible &&
      (!route.userData.origin || !route.userData.origin.equals(pos))
    ) {
      route.userData.origin = pos.clone();
      route.geometry.setFromPoints([
        pos.clone().add(new T.Vector3(0, 0.044, 0)),
        exit,
      ]);
      const distances = route.geometry.getAttribute("lineDistance");
      distances.setX(1, exit.distanceTo(pos));
      distances.needsUpdate = true;
    }
    renderer.render(scene, camera);
  });
  return () => {
    loop.stop();
    resize.disconnect();
    window.removeEventListener("keydown", key);
    window.removeEventListener("keyup", key);
    window.removeEventListener("blur", clear);
    destination.removeEventListener("click", go);
    next.removeEventListener("click", enter);
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    sun.shadow.dispose();
    renderer.dispose();
    canvas.remove();
  };
}

export default function Walk({ location, onTravel }) {
  const root = useRef(null);
  useEffect(() => walk(root.current, onTravel), [onTravel]);
  const back = stops[location - 1];
  const forward = stops[location + 1];
  return (
    <section
      className="playfield"
      ref={root}
      aria-label="Walk with Fede and his dog"
    >
      <div className="greeting">Hej!</div>
      <button className="destination">
        {back ? (
          <>
            <ArrowLeft /> {back.label} {back.icon && <back.icon />}
          </>
        ) : (
          <>
            <Plane /> {forward.label} <ArrowRight />
          </>
        )}
      </button>
      <button
        className="destination next-stop"
        data-stop={forward?.label}
        hidden
      >
        {forward?.label} <ArrowRight />
      </button>
    </section>
  );
}
