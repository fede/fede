import * as T from "three";

export const plazaX = 121;
export const cityStart = 108;

// The walk crosses Plaza de la República, with traffic on either side of the island.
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
  box(city, "#55575a", 10, -0.128, 0, 46, 0.24, 70);
  for (let j = -6; j <= 6; j++) {
    for (let i = -21; i <= 16; i++)
      box(city, limestone, j * 2.45, 0.003, i * 1.43, 0.052, 0.01, 0.74);
  }
  for (const z of [-0.89, 4.52]) {
    for (let j = -25; j < 44; j++)
      box(city, limestone, j * 0.527, 0.013, z, 0.26, 0.014, 1.44);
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
  box(city, limestone, 0, 0.075, -7, 11.2, 0.17, 11.6);
  box(city, grass, 0, 0.156, -7, 10.9, 0.054, 11.3);
  for (const s of [-1, 1]) {
    box(city, stone, s * 3.18, 0.204, -7, 0.85, 0.063, 11.36);
    for (let j = 0; j < 7; j++)
      box(city, "#366d36", s * 4.76, 0.362, -2.3 - j * 1.51, 0.73, 0.43, 1.13);
    box(city, "#b35341", s * 10, 0.007, -8, 1.92, 0.017, 16.8);
    for (const x of [9.04, 10.98])
      box(city, limestone, s * x, 0.025, -8, 0.052, 0.013, 16.66);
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
      z = -16 - random() * 2,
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
    for (const z of [-6.95, -10.5, 4.52]) {
      const x = s * (z > 0 ? 6.12 : 4.46);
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
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    const car = group(scene, plazaX + side * (i < 4 ? 6.51 : 8.11), 0.055, 0);
    car.rotation.y = side > 0 ? Math.PI : 0;
    box(car, "#1b1d23", 0, 0.31, 0, 1.12, 0.448, 2.54);
    box(car, glass, 0, 0.652, -0.12, 0.97, 0.376, 1.482);
    box(car, "#ffbc19", 0, 0.87, -0.12, 1.03, 0.122, 1.534);
    box(car, "#f6e8b3", 0, 0.996, -0.12, 0.418, 0.146, 0.18);
    for (const a of [-1, 1]) {
      box(car, "#f8ba2c", a * 0.48, 0.657, -0.142, 0.049, 0.382, 0.077);
      box(car, limestone, a * 0.371, 0.381, 1.277, 0.253, 0.104, 0.024);
      box(car, "#ce2a21", a * 0.371, 0.381, -1.277, 0.253, 0.104, 0.024);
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
    taxis.push(car);
  }
  return (time) =>
    taxis.forEach((taxi, i) => {
      const sign = i % 2 ? -1 : 1;
      taxi.position.z =
        sign * (((time * (i < 4 ? 2.4 : 3.1) + i * 7 + 8) % 30) - 15);
    });
}
