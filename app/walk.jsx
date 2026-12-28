import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, House, MessageCircle, Music, Music2, Plane, PlaneLanding } from "lucide-react";
import { timer } from "d3-timer";
import * as T from "three";
import { makeWorld } from "./diorama";
import { projects } from "./projects";
import { sofarRoom } from "./sofar.js";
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
function walk(root, onTravel, onVisit, onReady) {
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
  const { player, dog, boat, handlers, pose, advanceTraffic, bookingPoint, tarotWindow } = makeWorld(scene);
  const booking = root.querySelector(".booking-alert");
  const bookingScreen = new T.Vector3();
  const crew = root.querySelector(".ramp-crew");
  const crewPoint = new T.Vector3();
  const banana = root.querySelector(".boat-banana");
  const stickies = root.querySelector(".scrum-notes");
  const tarot = root.querySelector(".tarot-window");
  tarot.style.width = `${tarotWindow.width * 100}px`;
  tarot.style.height = `${tarotWindow.height * 100}px`;
  const wallCorner = new T.Vector3();
  const wallAcross = new T.Vector3();
  const wallDown = new T.Vector3();
  const bananaPoint = new T.Vector3();
  const destination = root.querySelector(".destination");
  const next = root.querySelector(".next-stop");
  let room;
  const greeting = root.querySelector(".greeting");
  const door = root.querySelector(".music-door");
  const doorway = new T.Vector3(-5, 1.45, -3.12);
  let concert;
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
  // Leave a sliver of the tarot window in view on portrait screens.
  if (root.clientWidth < root.clientHeight) pos.x = -1.75;
  player.rotation.y = 1.08;
  dog.rotation.y = 1.08;
  const dogOffset = new T.Vector3(0.6, 0, 0.8);
  dog.position.copy(dogOffset).applyQuaternion(player.quaternion).add(pos);
  let target = null,
    stop = 0,
    auto = false,
    last = 0,
    step = 0,
    pace = 0;
  const direction = new T.Vector3();
  const nextPosition = new T.Vector3();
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
    if (root.classList.contains("concert")) return;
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
    if (root.classList.contains("concert")) {
      if (event.type === "keydown" && event.key === "Escape" && !document.querySelector("dialog[open]")) onVisit(false);
      return;
    }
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
    v.x = clamp(v.x, -12, plazaX + 4.7);
    v.z = clamp(
      v.z,
      v.x >= cityStart ? 0 : inRoom(v.x) ? -0.06 : -1.45,
      v.x < 13 ? 1.7 : 3.9,
    );
  }
  function project(v, element, padding) {
    const point = v.clone().project(camera);
    const left = clamp(((point.x + 1) * w) / 2, padding, w - padding);
    element.style.left = `${left}px`;
    element.style.top = `${clamp(((1 - point.y) * h) / 2, 145, h - 100)}px`;
    return left;
  }
  // Both storefront links use 100 CSS pixels per world unit.
  function placeOnWall(link, x, y, z, width, height, side = false) {
    wallCorner.set(x, y, z).project(camera);
    wallAcross.set(side ? x : x + width, y, side ? z - width : z).project(camera);
    link.hidden = wallCorner.x > 1 || wallAcross.x < -1;
    if (link.hidden) return;
    wallAcross.sub(wallCorner);
    wallDown.set(x, y - height, z).project(camera).sub(wallCorner);
    const matrix = [
      wallAcross.x * w / (200 * width),
      -wallAcross.y * h / (200 * width),
      wallDown.x * w / (200 * height),
      -wallDown.y * h / (200 * height),
      (1 + wallCorner.x) * w / 2,
      (1 - wallCorner.y) * h / 2,
    ];
    link.style.transform = `matrix(${matrix.join(",")})`;
  }
  function turn(model, angle, f) {
    const delta = angle - model.rotation.y;
    model.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * f;
  }
  let firstFrame = true;
  const loop = timer(() => {
    if (!w) return;
    const ms = performance.now();
    const dt = Math.min((ms - last) / 1000, 0.5);
    last = ms;
    if (document.querySelector("dialog[open]")) {
      clear();
      return;
    }
    if (root.classList.contains("concert")) {
      if (!concert) {
        pose(0, 0, 0);
        concert = sofarRoom(player.clone());
      }
      clear();
      start();
      target = null;
      auto = false;
      concert.play(ms / 1000, w / h);
      renderer.render(concert.scene, concert.camera);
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
    const walking = direction.length() > 0.015;
    const speed = auto ? 4.3 : 3;
    const distance = Math.min(direction.length(), dt * speed);
    direction.setLength(walking ? speed : 0);
    nextPosition.copy(pos).addScaledVector(direction, distance / speed);
    constrain(nextPosition);
    const clearToCross = advanceTraffic(dt, direction, nextPosition);
    const moving = walking && clearToCross;
    if (moving) {
      pos.copy(nextPosition);
      turn(
        player,
        Math.atan2(direction.x, direction.z),
        1 - Math.exp(-15 * dt),
      );
      step += distance * 4.6;
    } else if (!walking) {
      target = null;
      auto = false;
    }
    pace += ((moving ? 1 : 0) - pace) * (1 - Math.exp(-15 * dt));
    const angle = player.rotation.y;
    const companion = dogOffset.clone().applyQuaternion(player.quaternion).add(pos);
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
    const zoom = T.MathUtils.lerp(baseZoom, (camera.top * 2) / 20.4, arrival);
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
    focus.lerp(new T.Vector3(pos.x + 0.4, 2.4, -1.5), arrival);
    focus.x -= (1 - reveal) * clamp(5.45 - camera.right, 0, 2.45);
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
    if (pos.x <= 22) {
      placeOnWall(stickies, 10, 2.35, -3.68, 2.16, 1.44, true);
      const { corner, width, height } = tarotWindow;
      placeOnWall(tarot, corner.x, corner.y, corner.z, width, height);
    } else {
      stickies.hidden = tarot.hidden = true;
    }
    const handler = stop === 1 ? handlers[0] : stop === 3 ? handlers[1] : null;
    if (handler) {
      crewPoint.copy(handler.worker.position).setY(2.55).project(camera);
      crew.hidden = Math.abs(crewPoint.x) > 1.1 || Math.abs(crewPoint.y) > 1.1;
      crew.style.left = `${(1 + crewPoint.x) * 50}%`;
      crew.style.top = `${(1 - crewPoint.y) * 50}%`;
      crew.style.fontSize = `${h * camera.zoom / (2 * camera.top)}px`;
    } else {
      crew.hidden = true;
    }
    // Anchor the bottom of the peel to the cabin roof in boat coordinates.
    const welcomeX = project(pos.clone().add(new T.Vector3(0, 2.34, 0)), greeting, Math.min(144, w / 2));
    bookingScreen.copy(bookingPoint).project(camera);
    const phoneX = (1 + bookingScreen.x) * w / 2;
    const left = clamp(phoneX - 50, 8, w - 184);
    booking.hidden = stop !== 0 || phoneX < 12 || phoneX > w - 12 ||
      (!greeting.hidden && left < welcomeX + 144);
    if (!booking.hidden) {
      booking.style.left = `${left}px`;
      booking.style.top = `${(1 - bookingScreen.y) * h / 2 - 0.83 * h * camera.zoom / (2 * camera.top)}px`;
      booking.style.setProperty("--tail", `${clamp(phoneX - left, 16, 160)}px`);
    }
    bananaPoint.set(0.1, 1.12, 0);
    boat.localToWorld(bananaPoint).project(camera);
    banana.hidden = stop !== 0 || Math.abs(bananaPoint.x) > 1.15;
    if (!banana.hidden) {
      banana.style.left = `${(1 + bananaPoint.x) * 50}%`;
      banana.style.top = `${(1 - bananaPoint.y) * 50}%`;
      banana.style.width = `${(h * camera.zoom) / (2 * camera.top)}px`;
      banana.style.rotate = `${-boat.rotation.z}rad`;
    }
    const point = doorway.clone().project(camera);
    door.hidden = stop !== 0 || Math.abs(point.x) > 1.2;
    if (!door.hidden) {
      const unit = h * camera.zoom / (2 * camera.top);
      door.style.cssText = `left:${(1 + point.x) * 50}%;top:${(1 - point.y) * 50}%;font-size:${unit}px`;
    }
    sun.target.position.copy(pos);
    sun.position.set(pos.x - 9, 18, pos.z + 11);
    sun.shadow.autoUpdate = moving || pace > 0.01 || pos.x >= cityStart - 5;
    exit.set(stop === 0 ? pos.x + 5 : pos.x - 5, pos.y + 0.05, 0.28);
    destination.classList.toggle("walking", auto);
    next.hidden = stop === 0 || stop === stops.length - 1 || auto;
    if (!next.hidden) project(new T.Vector3(pos.x + 6, 0.05, 2.1), next, 98);
    project(exit, destination, 90);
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
    if (firstFrame) {
      firstFrame = false;
      onReady(true);
    }
  });
  return () => {
    loop.stop();
    resize.disconnect();
    window.removeEventListener("keydown", key);
    window.removeEventListener("keyup", key);
    window.removeEventListener("blur", clear);
    destination.removeEventListener("click", go);
    next.removeEventListener("click", enter);
    function dispose(o) {
      if (o.isInstancedMesh) o.dispose();
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    }
    scene.traverse(dispose);
    concert?.scene.traverse(dispose);
    sun.shadow.dispose();
    renderer.dispose();
    canvas.remove();
  };
}

export default function Walk({ location, onTravel, concert, onVisit, onReady }) {
  const root = useRef(null);
  useEffect(
    () => walk(root.current, onTravel, onVisit, onReady),
    [onTravel, onVisit, onReady],
  );
  const back = stops[location - 1];
  const forward = stops[location + 1];
  return (
    <section
      className={concert ? "playfield concert" : "playfield"}
      ref={root}
      aria-label="Walk with Fede and his dog"
    >
      <div className="greeting welcome">
        <strong>Hej, welcome!</strong>
        Walk around and click or tap the glowing objects to explore.
      </div>
      <a
        className="booking-alert"
        href={projects.scen.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="you just got booked! Visit scen.live (opens in a new tab)"
        hidden
      >
        <MessageCircle aria-hidden="true" />
        <span><small>scen.live</small>you just got booked!</span>
      </a>
      <a
        className="tarot-window"
        href={projects.bullTarot.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Visit Bull Tarot (opens in a new tab)"
        hidden
      >
        <img src="/bull-tarot.svg" width="340" height="220" alt="" />
      </a>
      <a
        className="scrum-notes"
        href={projects.scrum.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Visit Scrum (opens in a new tab)"
        hidden
      >
        <span /><span /><span /><span /><span /><span />
      </a>
      <a
        className="ramp-crew"
        href={projects.rampCrew.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Hi! Visit Ramp Crew (opens in a new tab)"
        hidden
      >
        <span className="greeting">Hi!</span>
      </a>
      {location === 1 && (
        <a
          className="arlanda-sign"
          href={projects.rateAirports.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Welcome to Arlanda — visit Rate Airports (opens in a new tab)"
        >
          <PlaneLanding />
          <span>Welcome to <strong>Arlanda</strong></span>
          <ArrowUpRight />
        </a>
      )}
      <a className="boat-banana" href={projects.gorillas.href} target="_blank" rel="noopener noreferrer" aria-label="Visit Gorillabas (opens in a new tab)">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <defs>
            <linearGradient id="peel" x2="0.35" y2="1">
              <stop stopColor="#fffbd3" />
              <stop offset=".63" stopColor="#ffe42b" />
              <stop offset="1" stopColor="#ffab08" />
            </linearGradient>
          </defs>
          <path fill="url(#peel)" stroke="#fff49b" strokeWidth="1.5" d="M5 42Q41 48 44 15L42 7L49 5L51 14C72 42 33 72 5 46Z" />
          <path fill="none" stroke="#fffbd0" strokeWidth="2.5" strokeLinecap="round" d="M12 46Q45 51 49 20" />
          <path fill="#72421e" d="M41 6L49 3L50 8L43 10ZM4 41L9 42L7 48L3 46Z" />
        </svg>
      </a>
      <button className="music-door" aria-label="Enter Sofar Sounds" onClick={() => onVisit(true)}>
        <Music /><Music2 /><Music />
      </button>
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
