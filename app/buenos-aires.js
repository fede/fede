import * as T from "three";

export const plazaX = 123;
export const cityStart = 108;

// The lane markings and taxis share the same circular layout.
const centerZ = -3.5;
const curb = 9.8;
const laneWidth = 1.9;
const outer = curb + 2 * laneWidth;

const roadDistance = ({ x, z }) => Math.hypot(x - plazaX, z - centerZ);
const braking = 2.5;
const acceleration = 1.8;
const queueSpacing = 3.35;

// Track distance to the stop line along each lane. Cars keep their order
// around the loop, including when the lead car wraps past the crossing.
export function roundabout(taxis) {
  const lanes = [0, 1].map((lane) => {
    const radius = curb + (lane + 0.5) * laneWidth;
    const length = 2 * Math.PI * radius;
    const cruise = lane ? 3.1 : 2.4;
    // Leave room for the bonnet beyond the full walkable strip, even off the stripes.
    const stop = Math.PI - Math.asin((6.4 - centerZ) / radius);
    const crossing = (Math.PI - Math.asin((-2.4 - centerZ) / radius) - stop) * radius;
    const cars = taxis.filter((_, i) => i % 2 === lane).map((taxi, i, row) => ({
      ...taxi, distance: (i + 0.5 * lane) * length / row.length, speed: cruise,
    }));
    return { radius, length, cruise, stop, crossing, cars };
  });
  let occupied = false;
  function update(dt, player, dog, velocity) {
    const radius = roadDistance(player);
    const radialSpeed = ((player.x - plazaX) * velocity.x + (player.z - centerZ) * velocity.z) / radius;
    const companion = roadDistance(dog);
    // Ask for a gap early on the long approach, but let traffic flow in the plaza.
    const walkerApproaching = player.x < plazaX && (
      (radius >= curb - 1.9 && radius <= outer + 2 + Math.max(0, -radialSpeed) * 5) ||
      (radius < curb && radialSpeed > 0.1 && radius + radialSpeed * 5 >= curb)
    );
    const dogCrossing = dog.x < plazaX && companion > curb - 1 && companion < outer + 1;
    occupied = false;
    for (const { radius, length, cruise, stop, crossing, cars } of lanes) {
      // Plan against the same snapshot so a queue can't overlap at low frame rates.
      cars.forEach((taxi, i) => {
        const ahead = cars[(i + cars.length - 1) % cars.length];
        const gap = T.MathUtils.euclideanModulo(taxi.distance - ahead.distance, length) - queueSpacing;
        const room = Math.max(0, walkerApproaching || dogCrossing ? Math.min(gap, taxi.distance) : gap);
        const safeSpeed = Math.sqrt(2 * braking * room);
        taxi.lights.emissiveIntensity = safeSpeed <= taxi.speed ? 2 : 0;
        taxi.speed = Math.min(cruise, taxi.speed + acceleration * dt, safeSpeed);
        taxi.travel = Math.min(room, taxi.speed * dt);
      });
      for (const taxi of cars) {
        taxi.distance -= taxi.travel;
        if (taxi.distance < 0) taxi.distance += length;
        if (taxi.distance > length - crossing) occupied = true;
        const angle = stop - taxi.distance / radius;
        taxi.car.position.x = plazaX + radius * Math.cos(angle);
        taxi.car.position.z = centerZ + radius * Math.sin(angle);
        taxi.car.rotation.y = -angle;
      }
    }
  }
  // A taxi already past the line must clear the crossing before entry.
  function canEnter(point) {
    const radius = roadDistance(point);
    return !occupied || point.x >= plazaX || radius < curb - 1.5 || radius > outer + 1.5;
  }
  return { update, canEnter };
}

export function buenosAires(
  scene,
  { group, box, tube, mesh, sign, bake, random },
) {
  const city = group(scene, plazaX);
  const limestone = "#fff4d9",
    stone = "#c5b7a8",
    glass = "#344e62",
    iron = "#303745",
    grass = "#6e9f47";
  box(city, stone, 9, -0.12, 0, 48, 0.24, 70);
  function ring(inner, radius, height, color) {
    const road = new T.RingGeometry(inner, radius, 160).rotateX(-Math.PI / 2);
    mesh(city, road, color, 0, height, centerZ, 1, 1, 1);
  }
  ring(curb, outer, 0.015, "#55575a");
  ring(curb, curb + 0.09, 0.025, limestone);
  ring(outer - 0.09, outer, 0.025, limestone);
  tube(city, stone, 0, 0.027, centerZ, curb * 2, 0.054, curb * 2);
  const divider = curb + laneWidth;
  for (let i = 0; i < 56; i++) {
    const a = (i * Math.PI) / 28;
    const z = centerZ + divider * Math.sin(a);
    if (Math.abs(z - 1.5) < 1.45) continue;
    box(city, limestone, divider * Math.cos(a), 0.025, z, 0.068, 0.01, 0.67).rotation.y = -a;
  }
  // Zebra crossings follow the walk across both sides of the roundabout.
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const z = 1.5 + i * 0.42;
      const innerX = Math.sqrt(curb ** 2 - (z - centerZ) ** 2);
      const outerX = Math.sqrt(outer ** 2 - (z - centerZ) ** 2);
      box(city, limestone, side * (innerX + outerX) / 2, 0.028, z, outerX - innerX - 0.52, 0.012, 0.22);
    }
  }
  box(city, stone, 0, 0.029, 1.6, 11.2, 0.062, 5.6);
  for (let i = -8; i <= 8; i++)
    for (let j = 0; j < 9; j++) {
      box(
        city,
        [stone, "#d9cfc1", "#e3d5bd"][Math.floor(random() * 3)],
        i * 0.655,
        0.06,
        -0.89 + j * 0.615,
        0.641,
        0.015,
        0.601,
      );
    }
  box(city, limestone, 0, 0.075, -6.25, 11.2, 0.17, 10.1);
  box(city, grass, 0, 0.156, -6.25, 10.9, 0.054, 9.8);
  for (const s of [-1, 1]) {
    box(city, stone, s * 3.18, 0.204, -6.25, 0.85, 0.063, 9.86);
    for (let j = 0; j < 6; j++)
      box(city, "#366d36", s * 4.76, 0.362, -2.3 - j * 1.51, 0.73, 0.43, 1.13);
  }
  // Tapered shaft, four high observation openings and the pyramidal cap.
  const monument = group(city, 0, 0, -4.72);
  for (let j = 0; j < 4; j++)
    box(
      monument,
      limestone,
      0,
      0.21 + j * 0.094,
      0,
      3 - j * 0.43,
      0.117,
      3 - j * 0.43,
    );
  const shaft = new T.CylinderGeometry(0.61, 1.024, 7.65, 4).rotateY(
    Math.PI / 4,
  );
  mesh(monument, shaft, "#fff8e5", 0, 4.395, 0, 1, 1, 1);
  const cap = new T.ConeGeometry(0.63, 0.89, 4).rotateY(Math.PI / 4);
  mesh(monument, cap, limestone, 0, 8.654, 0, 1, 1, 1);
  for (let i = 0; i < 4; i++) {
    const face = group(monument);
    face.rotation.y = (i * Math.PI) / 2;
    box(face, "#403e3d", 0, 7.84, 0.452, 0.156, 0.28, 0.023);
    box(face, "#ada296", 0, 7.7, 0.476, 0.222, 0.039, 0.086);
    if (i === 0) {
      box(face, "#685345", 0, 1.025, 0.72, 0.375, 0.96, 0.042);
      sign(face, "1936", "#967e69", 0, 2.28, 0.677, 0.49, 0.21);
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = -12 + i * 3.35,
      z = centerZ - outer - 3.5 - random() * 2,
      h = 4.5 + random() * 9;
    const building = group(city, x, 0, z);
    const facade = ["#edcfaf", "#ba8e78", "#d5cabb", "#b7b1a6", "#ead8c2"][
      i % 5
    ];
    box(building, facade, 0, h / 2, 0, 3.32, h, 4);
    box(building, stone, 0, h + 0.48, 0, 2.51, 1.03, 3);
    box(building, limestone, 0, h, 0, 3.52, 0.25, 4.25);
    for (let k = 1; k < h - 0.4; k += 1.14) {
      box(building, limestone, 0, k - 0.45, 2, 0.99 * 3.35, 0.094, 0.27);
      for (let j = -2; j <= 2; j++) {
        box(building, glass, j * 0.628, k, 2.024, 0.394, 0.743, 0.078);
        box(building, facade, j * 0.628, k, 2.07, 0.031, 0.743, 0.028);
      }
    }
  }
  // Argentine flags, jacarandas, signals and the avenue sign.
  for (const s of [-1, 1]) {
    const pole = group(city, s * 3.91, 0, -2.24);
    tube(pole, iron, 0, 1.86, 0, 0.052, 3.72, 0.052);
    box(pole, "#6abef2", 0.72, 3.22, 0, 1.424, 0.829, 0.033);
    box(pole, "#fefefe", 0.72, 3.22, 0, 1.424, 0.28, 0.039);
    tube(pole, "#ffb522", 0.72, 3.22, 0.024, 0.187, 0.024, 0.187).rotation.x =
      Math.PI / 2;
    const signal = group(city, s * 5.36, 0, -1.27);
    tube(signal, iron, 0, 1.22, 0, 0.07, 2.44, 0.07);
    box(signal, iron, 0, 2.51, 0, 0.35, 0.99, 0.23);
    for (let i = 0; i < 3; i++)
      tube(
        signal,
        i === 0 ? "#ff4024" : "#16232b",
        0,
        2.815 - i * 0.3,
        0.131,
        0.189,
        0.07,
        0.189,
      ).rotation.x = Math.PI / 2;
    for (const z of [-6.95, -10.5, 3.95]) {
      const x = s * (z > 0 ? 5.17 : 4.46);
      tube(city, "#6c432d", x, 1.16, z, 0.183, 2.32, 0.183);
      const foliage = new T.IcosahedronGeometry(0.5, 1);
      for (let i = 0; i < 62; i++) {
        const a = i * 2.4,
          r = random() * 1.21;
        mesh(
          city,
          foliage,
          ["#875db6", "#a484d3", "#a777c4", "#634c95", "#456741"][i % 5],
          x + Math.cos(a) * r,
          2.3 + random() * 0.89 - r * 0.39,
          z + Math.sin(a) * r,
          0.75,
          0.68,
          0.78,
        );
      }
    }
  }
  box(city, iron, -4.36, 1.84, -1.22, 2.12, 0.398, 0.1);
  sign(city, "Av. 9 de Julio", limestone, -4.36, 1.84, -1.16, 1.89, 0.315);
  // Keep the buildings and street furniture in one draw call.
  bake(city);

  const taxis = [];
  const taxiCount = 10;
  for (let i = 0; i < taxiCount; i++) {
    const car = group(scene, 0, 0.055, 0);
    const lights = new T.MeshStandardMaterial({ color: "#ce2a21", emissive: "#ff3320" });
    box(car, "#1b1d23", 0, 0.31, 0, 1.12, 0.448, 2.54);
    box(car, glass, 0, 0.652, -0.12, 0.97, 0.376, 1.482);
    box(car, "#ffbc19", 0, 0.87, -0.12, 1.03, 0.122, 1.534);
    box(car, "#f6e8b3", 0, 0.996, -0.12, 0.418, 0.146, 0.18);
    for (const a of [-1, 1]) {
      box(car, "#f8ba2c", a * 0.48, 0.657, -0.142, 0.049, 0.382, 0.077);
      box(car, limestone, a * 0.371, 0.381, 1.277, 0.253, 0.104, 0.024);
      box(car, lights, a * 0.371, 0.381, -1.277, 0.253, 0.104, 0.024);
      for (const k of [-1, 1])
        tube(
          car,
          "#141416",
          a * 0.523,
          0.18,
          k * 0.828,
          0.418,
          0.16,
          0.418,
        ).rotation.z = Math.PI / 2;
    }
    taxis.push({ car, lights });
  }
  return roundabout(taxis);
}
