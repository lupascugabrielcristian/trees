import * as THREE from 'three';

const TAU = Math.PI * 2;
const SEGMENTS = 26;
export const WATER_LEVEL = .036;

function outline(x, z, width, depth, angle, phase) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const edge = t => 1 + .10 * Math.sin(t * 3 + phase) + .05 * Math.sin(t * 5 - phase);
  function point(t, radius = 1) {
    const rim = edge(t) * radius;
    const px = Math.cos(t) * width * rim, pz = Math.sin(t) * depth * rim;
    return [x + px * cos - pz * sin, z + px * sin + pz * cos];
  }
  function radiusAt(px, pz) {
    const dx = px - x, dz = pz - z;
    const u = (dx * cos + dz * sin) / width;
    const v = (dz * cos - dx * sin) / depth;
    return Math.hypot(u, v) / edge(Math.atan2(v, u));
  }
  return {
    x, z, point, radiusAt,
    clears: (px, pz, margin = 0) => radiusAt(px, pz) > 1.06 + margin / depth,
    ring: radius => Array.from({ length: SEGMENTS }, (_, i) => point(i / SEGMENTS * TAU, radius)),
  };
}

export function findPond(shape, trail, rand, camera) {
  const route = trail.getSpacedPoints(72);
  const poses = Array.from({ length: 110 }, () => {
    const angle = rand() * TAU, radius = .28 + rand() * .47;
    const x = Math.cos(angle) * radius * 5.83;
    const z = Math.sin(angle) * radius * 4.15;
    const score = (x * camera.x + z * camera.z) / Math.hypot(camera.x, camera.z) - Math.abs(radius - .62) + .24 * rand();
    return { x, z, angle: rand() * TAU, phase: rand() * TAU, score };
  }).sort((a, b) => b.score - a.score);
  // Leave room for the bank and favor the part of the island visible from the default camera.
  for (const size of [1, .84, .70]) for (const { x, z, angle, phase } of poses) {
    const pond = outline(x, z, 1.30 * size, .73 * size, angle, phase);
    if (!pond.ring(1.38).every(([px, pz]) => shape.contains(px, pz, 1, .96))) continue;
    if (route.some(point => !pond.clears(point.x, point.z, .59))) continue;
    return { ...pond, ...landingSite(pond, camera) };
  }
  return null;
}

function lilyPads(pond, rand) {
  const positions = [], shades = [];
  const greens = ['#50783a', '#72923d', '#88a54d', '#4b743d'];
  const color = new THREE.Color();
  for (let i = 0; i < 21; i++) {
    const angle = (i % 3) * 2.05 + (rand() - .5) * 1.02;
    const [x, z] = pond.point(angle, .50 + rand() * .36);
    const radius = .034 + rand() * .052, y = WATER_LEVEL + .009 + rand() * .006;
    const start = rand() * TAU;
    color.set(greens[i % greens.length]);
    for (let j = 0; j < 8; j++) {
      const a = start + j / 8 * 5.57, b = start + (j + 1) / 8 * 5.57;
      positions.push(x, y, z, x + Math.cos(b) * radius, y, z + Math.sin(b) * radius,
        x + Math.cos(a) * radius, y, z + Math.sin(a) * radius);
      const tint = color.clone().multiplyScalar(j % 2 ? .91 : 1);
      for (let k = 0; k < 3; k++) shades.push(tint.r, tint.g, tint.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }));
}

function landingSite(pond, camera) {
  const angles = Array.from({ length: 16 }, (_, i) => i / 16 * TAU);
  const facing = angles.reduce((best, angle) => {
    const [x, z] = pond.point(angle);
    const [bx, bz] = pond.point(best);
    return x * camera.x + z * camera.z > bx * camera.x + bz * camera.z ? angle : best;
  }, 0);
  const [x0, z0] = pond.point(facing, 1.30);
  const [x1, z1] = pond.point(facing, .64);
  const dx = x1 - x0, dz = z1 - z0;
  const length = Math.hypot(dx, dz);
  return {
    landing: { x0, z0, x1, z1, length, yaw: Math.atan2(dx, dz) },
    clearsLanding(x, z, margin = 0) {
      const t = THREE.MathUtils.clamp(((x - x0) * dx + (z - z0) * dz) / (length * length), 0, 1);
      return Math.hypot(x - x0 - dx * t, z - z0 - dz * t) > .25 + margin;
    },
  };
}

function landing({ x0, z0, x1, z1, length, yaw }, terrainHeight, frozen) {
  const group = new THREE.Group();
  const deck = Math.max(terrainHeight(x0, z0) + .032, WATER_LEVEL + .09);
  const wood = frozen ? ['#8c857b', '#958d82', '#7f7a72', '#a29b90'] : ['#a0907c', '#a99985', '#8d7d6a', '#af9f8b'];
  const timbers = wood.map(color => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  for (let i = 0; i < 6; i++) {
    const t = (i + .5) / 6;
    const board = new THREE.Mesh(new THREE.BoxGeometry(.44, .032, length / 6 - .005), timbers[i % 4]);
    board.position.set(THREE.MathUtils.lerp(x0, x1, t), deck, THREE.MathUtils.lerp(z0, z1, t));
    board.rotation.y = yaw;
    board.castShadow = true;
    board.receiveShadow = true;
    group.add(board);
  }
  for (const side of [-1, 1]) {
    const height = deck - WATER_LEVEL + .085;
    const post = new THREE.Mesh(new THREE.BoxGeometry(.04, height, .045), timbers[2]);
    post.position.set(x1 + side * .18 * Math.cos(yaw), deck - height * .38, z1 - side * .18 * Math.sin(yaw));
    post.rotation.y = yaw;
    group.add(post);
  }
  return group;
}

export function makePondSurface(pond, frozen, terrainHeight, rand) {
  const group = new THREE.Group();
  const positions = [pond.x, WATER_LEVEL, pond.z];
  const colors = [], indices = [];
  const deep = new THREE.Color(frozen ? '#3d748f' : '#204f42');
  const shallows = new THREE.Color(frozen ? '#bbdde8' : '#72a78c');
  const midtone = new THREE.Color(frozen ? '#83bbcd' : '#447e77');
  const shade = new THREE.Color();
  colors.push(deep.r, deep.g, deep.b);
  for (const radius of [.53, .83, 1.045]) {
    for (const [i, [x, z]] of pond.ring(radius).entries()) {
      positions.push(x, WATER_LEVEL, z);
      shade.copy(deep).lerp(shallows, radius ** (frozen ? 4 : 2.8));
      shade.lerp(midtone, Math.max(0, Math.sin(i * 1.4 + radius * 4)) * .16);
      colors.push(shade.r, shade.g, shade.b);
    }
  }
  for (let i = 0; i < SEGMENTS; i++) {
    const next = (i + 1) % SEGMENTS;
    indices.push(0, next + 1, i + 1);
    for (let r = 0; r < 2; r++) {
      const a = i + r * SEGMENTS + 1, b = next + r * SEGMENTS + 1;
      const c = a + SEGMENTS, d = b + SEGMENTS;
      indices.push(a, b, c, b, d, c);
    }
  }
  const surface = new THREE.BufferGeometry();
  surface.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  surface.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  surface.setIndex(indices);
  const water = new THREE.Mesh(surface, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  group.add(water, landing(pond.landing, terrainHeight, frozen));
  if (!frozen) group.add(lilyPads(pond, rand));

  const highlights = Array.from({ length: frozen ? 5 : 4 }, (_, i) => {
    const points = [];
    for (let j = 0; j < 11; j++) {
      const t = j / 10;
      const angle = frozen ? i * 1.31 + Math.sin(j * 2.1) * .025 : i * 1.55 + (t - .5) * 1.05;
      const radius = frozen ? .72 + t * .24 : .22 + i * .12 + .035 * Math.sin(t * Math.PI);
      const [x, z] = pond.point(angle, radius);
      points.push(new THREE.Vector3(x, WATER_LEVEL + .004, z));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({
      color: frozen ? '#ecfbff' : '#d8fcf0', transparent: true, opacity: frozen ? .48 : .37, depthWrite: false,
    }));
    group.add(line);
    return line;
  });
  return {
    mesh: group,
    update(time, strength, still) {
      if (frozen || still) return;
      highlights.forEach((line, i) => {
        line.material.opacity = .22 + (.25 + strength * .14) * (.5 + .5 * Math.sin(time * 1.6 + i * 1.65));
      });
    },
    dispose() {
      const materials = new Set();
      group.traverse(mesh => { if (mesh.material) materials.add(mesh.material); });
      for (const material of materials) material.dispose();
    },
  };
}
