import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DEFAULT_REGION, regionFor } from './regions.js';
import { createFlock } from './birds.js';
import { createAnimalWalk, legPose } from './animal-motion.js';
import { findPond, makePondSurface, WATER_LEVEL } from './pond.js';
import { coatTerrain } from './trail.js';

const TAU = Math.PI * 2;
const home = new THREE.Vector3(10, 8.1, 13);
const focus = new THREE.Vector3(0, 0.57, 0);
const LANDSCAPE_KEY = 'grove-landscape-seed';
// Fallback ground palette; each region supplies its own `ground` theme (see regions.js).
const DEFAULT_GROUND = {
  grass: ['#91a755', '#8ca256', '#9aae61', '#a0b16a', '#a3b76c', '#96a95d', '#8da357', '#9eae61', '#a7b975'],
  soil: ['#647d42', '#98794e', '#8d6948', '#795a42'],
  blades: ['#607b43', '#748c48', '#829a50', '#b0b978', '#c3c882'],
  bush: ['#4e713f', '#608449', '#6b904a', '#79994e', '#88a253'],
  rock: ['#888d77', '#989d86', '#a9ab96', '#b8b9a0', '#777f6d'],
  flowers: ['#e8dca6', '#f4edc7', '#f1edd7', '#dec478', '#d9b9a1'],
  path: ['#c8b77f', '#caba84', '#cfc18b', '#c5b47e', '#d1c28d', '#ccbb85'],
  cover: 1,
  blooms: 1,
};

function hash(text) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

function random(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let result = Math.imul(seed ^ seed >>> 15, seed | 1);
    result ^= result + Math.imul(result ^ result >>> 7, result | 61);
    return ((result ^ result >>> 14) >>> 0) / 4294967296;
  };
}

const choose = (items, rand) => items[Math.floor(rand() * items.length)];
const between = (a, b, rand) => a + (b - a) * rand();
const mix = (a, b, t) => a + (b - a) * t;

function hoursNow() {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
}

// Lighting keyframes over a 24-hour cycle. Colors are final display values.
const DAY_KEYS = [
  { hour: 0,    sky: '#1e2823', sun: '#b4b2a6', sunI: 0.45, hemi: 0.32, hemiSky: '#283029', hemiGround: '#0d120e', fill: 0.16, rim: 0.30 },
  { hour: 5.5,  sky: '#39453c', sun: '#c9c6b8', sunI: 0.55, hemi: 0.45, hemiSky: '#39423a', hemiGround: '#10140f', fill: 0.20, rim: 0.40 },
  { hour: 7,    sky: '#efe0bd', sun: '#ff9c47', sunI: 1.50, hemi: 0.80, hemiSky: '#f4e6c3', hemiGround: '#4a3520', fill: 0.30, rim: 0.70 },
  { hour: 10,   sky: '#f2f0e2', sun: '#ffe3b0', sunI: 2.40, hemi: 1.15, hemiSky: '#f4f2e4', hemiGround: '#3f4a2d', fill: 0.40, rim: 1.05 },
  { hour: 12.5, sky: '#f6f4e9', sun: '#fff4e0', sunI: 3.00, hemi: 1.30, hemiSky: '#faf9ee', hemiGround: '#3f4a2d', fill: 0.45, rim: 1.30 },
  { hour: 15,   sky: '#f1efe0', sun: '#ffe0ab', sunI: 2.50, hemi: 1.18, hemiSky: '#f4f0e0', hemiGround: '#3f4a2d', fill: 0.42, rim: 1.15 },
  { hour: 18,   sky: '#e6bf97', sun: '#ff7c3d', sunI: 1.60, hemi: 0.82, hemiSky: '#eccf9e', hemiGround: '#3a271d', fill: 0.32, rim: 0.85 },
  { hour: 20,   sky: '#37433a', sun: '#9a978a', sunI: 0.70, hemi: 0.42, hemiSky: '#3b4439', hemiGround: '#0e120e', fill: 0.22, rim: 0.55 },
  { hour: 24,   sky: '#1e2823', sun: '#b4b2a6', sunI: 0.45, hemi: 0.32, hemiSky: '#283029', hemiGround: '#0d120e', fill: 0.16, rim: 0.30 },
];

// Sun sweeps east → west across the day, never dipping below the horizon.
function sunPositionFor(hours) {
  const elev = Math.sin((hours - 6) / 12 * Math.PI);
  const sweep = -Math.cos((hours - 6) / 12 * Math.PI);
  const height = 0.32 + 0.68 * Math.max(0, elev);
  return [sweep * 9.8, height * 10.2, 6.6];
}

function lightingFor(hours) {
  const h = ((hours % 24) + 24) % 24;
  let a = DAY_KEYS[0], b = DAY_KEYS[DAY_KEYS.length - 1];
  for (let i = 0; i < DAY_KEYS.length - 1; i++) {
    if (h >= DAY_KEYS[i].hour && h <= DAY_KEYS[i + 1].hour) { a = DAY_KEYS[i]; b = DAY_KEYS[i + 1]; break; }
  }
  let t = (h - a.hour) / (b.hour - a.hour || 1);
  t = t * t * (3 - 2 * t);
  const lerpColor = (from, to) => new THREE.Color(from).lerp(new THREE.Color(to), t);
  return {
    sky: lerpColor(a.sky, b.sky),
    sun: lerpColor(a.sun, b.sun),
    sunI: mix(a.sunI, b.sunI, t),
    hemi: mix(a.hemi, b.hemi, t),
    hemiSky: lerpColor(a.hemiSky, b.hemiSky),
    hemiGround: lerpColor(a.hemiGround, b.hemiGround),
    fill: mix(a.fill, b.fill, t),
    rim: mix(a.rim, b.rim, t),
    position: sunPositionFor(h),
  };
}

function newSeed() {
  const values = new Uint32Array(1);
  globalThis.crypto?.getRandomValues?.(values);
  return (values[0] || Math.floor(Math.random() * 4294967295) + 1) >>> 0;
}

function groveSeed() {
  try {
    const saved = Number(localStorage.getItem(LANDSCAPE_KEY));
    if (Number.isInteger(saved) && saved > 0) return saved >>> 0;
    const seed = newSeed();
    localStorage.setItem(LANDSCAPE_KEY, String(seed));
    return seed;
  } catch {
    return newSeed();
  }
}

function islandShape(rand) {
  const count = Math.floor(between(22, 38, rand));
  const phase = [rand() * TAU, rand() * TAU, rand() * TAU, rand() * TAU];
  const outline = Array.from({ length: count }, (_, i) => {
    const angle = i / count * TAU;
    const radius = 1
      + Math.sin(angle * 3 + phase[0]) * between(.045, .09, rand)
      + Math.sin(angle * 5 + phase[1]) * between(.03, .06, rand)
      + Math.sin(angle * 8 + phase[2]) * between(.012, .03, rand)
      + Math.sin(angle * 13 + phase[3]) * between(.006, .016, rand)
      + between(-.03, .03, rand);
    return [Math.cos(angle) * radius * 5.83, Math.sin(angle) * radius * 4.15];
  });
  return {
    outline,
    contains(x, z, scale = 1, inset = 1) {
      x /= scale * inset;
      z /= scale * inset;
      let inside = false;
      for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
        const [ax, az] = outline[i], [bx, bz] = outline[j];
        if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
      }
      return inside;
    },
  };
}

function scatterPoint(rand, shape, clear, scale, inset = .91) {
  for (let attempt = 0; attempt < 80; attempt++) {
    const angle = rand() * TAU, radius = Math.sqrt(rand());
    const x = Math.cos(angle) * radius * 5.65 * scale;
    const z = Math.sin(angle) * radius * 4.02 * scale;
    if (shape.contains(x, z, scale, inset) && clear(x, z, .08)) return [x, z];
  }
  return null;
}

const flatMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
const terrainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide });

function windblownGrass(triangles, wind) {
  const material = terrainMaterial.clone();
  material.onBeforeCompile = shader => {
    shader.uniforms.windTime = wind.time;
    shader.uniforms.windStrength = wind.strength;
    shader.uniforms.windDirection = wind.direction;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float bladeFlex;
        uniform float windTime, windStrength;
        uniform vec2 windDirection;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float wave = windTime * 1.8 - dot(position.xz, windDirection) * 1.45;
        float bend = windStrength * bladeFlex * (0.63 + 0.35 * sin(wave) + 0.16 * sin(wave * 2.2 + position.z));
        transformed.xz += windDirection * bend;
        transformed.y -= bend * 0.26;`);
  };
  const blades = faceted(triangles, material);
  const flex = new Float32Array(triangles.length * 3);
  triangles.forEach(([base, , tip], i) => { flex[3 * i + 2] = (tip[1] - base[1]) * 1.45; });
  blades.geometry.setAttribute('bladeFlex', new THREE.BufferAttribute(flex, 1));
  blades.geometry.computeBoundingSphere();
  blades.geometry.boundingSphere.radius += .5;
  blades.receiveShadow = true;
  return blades;
}

function faceted(triangles, material = flatMaterial) {
  const positions = [], colors = [];
  const shade = new THREE.Color();
  for (const [a, b, c, color] of triangles) {
    shade.set(color);
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(shade.r, shade.g, shade.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}

// Like `faceted`, but shares the vertices where triangles meet and averages their colours and normals, so the
// ground surface rolls smoothly between facets instead of showing a hard crease at every shared edge.
function smoothSheet(triangles, material) {
  const positions = [], colors = [], index = [];
  const vertex = new Map(), sums = new Map();
  const key = p => `${p[0].toFixed(4)}|${p[1].toFixed(4)}|${p[2].toFixed(4)}`;
  for (const [a, b, c, color] of triangles) {
    for (const p of [a, b, c]) {
      const id = key(p);
      let i = vertex.get(id);
      if (i === undefined) {
        i = positions.length / 3;
        vertex.set(id, i);
        positions.push(p[0], p[1], p[2]);
        sums.set(id, [0, 0, 0, 0]);
      }
      const sum = sums.get(id);
      sum[0] += color.r; sum[1] += color.g; sum[2] += color.b; sum[3] += 1;
      index.push(i);
    }
  }
  for (const [id, [r, g, b, count]] of sums) {
    const i = vertex.get(id);
    colors[i * 3] = r / count;
    colors[i * 3 + 1] = g / count;
    colors[i * 3 + 2] = b / count;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}

function paint(geometry, colors, rand) {
  const shape = geometry.index ? geometry.toNonIndexed() : geometry;
  if (shape !== geometry) geometry.dispose();
  const count = shape.attributes.position.count;
  const values = [], shade = new THREE.Color();
  for (let i = 0; i < count; i += 3) {
    shade.set(choose(colors, rand));
    for (let vertex = 0; vertex < 3; vertex++) values.push(shade.r, shade.g, shade.b);
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(values, 3));
  const mesh = new THREE.Mesh(shape, flatMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Smooth seeded value noise over the ground plane. Facets that lie close together sample nearby values, so tone
// and height form soft patches instead of unrelated per-facet picks.
function noiseField(rand) {
  const size = 64, cells = new Float32Array(size * size);
  for (let i = 0; i < cells.length; i++) cells[i] = rand();
  return (x, z) => {
    let sum = 0, weight = 0, amplitude = 1;
    for (let octave = 0; octave < 3; octave++) {
      const xi = Math.floor(x), zi = Math.floor(z), tx = x - xi, tz = z - zi;
      const sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
      const cell = (a, b) => cells[(a & 63) + (b & 63) * size];
      const north = mix(cell(xi, zi), cell(xi + 1, zi), sx), south = mix(cell(xi, zi + 1), cell(xi + 1, zi + 1), sx);
      sum += mix(north, south, sz) * amplitude;
      weight += amplitude;
      amplitude *= .5;
      x = x * 2.07 + 19.19;
      z = z * 2.07 + 7.47;
    }
    return sum / weight;
  };
}

// Delaunay triangulation (Bowyer–Watson) of XZ points, returned as index triples. Facets come out irregular in
// every direction, with no ring or vertex at the centre for them to fan around.
function triangulate(points) {
  const count = points.length, flat = [];
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, , z] of points) {
    flat.push(x, z);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  const reach = Math.max(maxX - minX, maxZ - minZ) * 8 + 1, midX = (minX + maxX) / 2, midZ = (minZ + maxZ) / 2;
  flat.push(midX - reach, midZ - reach * .6, midX, midZ + reach, midX + reach, midZ - reach * .6);
  const circle = (a, b, c) => {
    // Work relative to the first vertex so the terms stay small and well conditioned.
    const ax = flat[a * 2], az = flat[a * 2 + 1], bx = flat[b * 2] - ax, bz = flat[b * 2 + 1] - az, cx = flat[c * 2] - ax, cz = flat[c * 2 + 1] - az;
    // Four times the signed area. Points split along a shore edge are exactly collinear and have no circle; an
    // empty one leaves such a zero-area face inert instead of letting a degenerate result corrupt later removals.
    const d = 2 * (bx * cz - cx * bz);
    if (Math.abs(d) < 1e-9) return [0, 0, -1];
    const b2 = bx * bx + bz * bz, c2 = cx * cx + cz * cz;
    const ux = (b2 * cz - c2 * bz) / d, uz = (bx * c2 - b2 * cx) / d;
    return [ux + ax, uz + az, ux * ux + uz * uz];
  };
  let faces = [[count, count + 1, count + 2, ...circle(count, count + 1, count + 2)]];
  for (let p = 0; p < count; p++) {
    const px = flat[p * 2], pz = flat[p * 2 + 1], kept = [], edges = new Map();
    for (const face of faces) {
      if ((px - face[3]) ** 2 + (pz - face[4]) ** 2 > face[5]) { kept.push(face); continue; }
      for (let k = 0; k < 3; k++) {
        const u = face[k], v = face[(k + 1) % 3], key = Math.min(u, v) * (count + 3) + Math.max(u, v);
        if (edges.has(key)) edges.delete(key); else edges.set(key, [u, v]);
      }
    }
    for (const [u, v] of edges.values()) kept.push([u, v, p, ...circle(u, v, p)]);
    faces = kept;
  }
  return faces.filter(([a, b, c]) => a < count && b < count && c < count);
}

// Sutherland–Hodgman clip of a convex facet to one convex outline wedge.
function convexClip(subject, wedge, winding) {
  let polygon = subject;
  for (let k = 0; k < 3 && polygon.length; k++) {
    const u = wedge[k], v = wedge[(k + 1) % 3], out = [];
    // Distances are positive on the interior side of each wedge edge.
    const side = point => ((v[0] - u[0]) * (point[2] - u[2]) - (v[2] - u[2]) * (point[0] - u[0])) * winding;
    for (let i = 0; i < polygon.length; i++) {
      const p = polygon[i], q = polygon[(i + 1) % polygon.length], dp = side(p), dq = side(q);
      if (dp >= 0) out.push(p);
      if ((dp >= 0) !== (dq >= 0)) {
        const t = dp / (dp - dq);
        const hit = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        // Crossings on the shore edge lie on the cliff's top rim, so they take its height.
        if (k === 1) hit[1] = u[1] + (v[1] - u[1]) * (Math.abs(v[0] - u[0]) > Math.abs(v[2] - u[2]) ? (hit[0] - u[0]) / (v[0] - u[0]) : (hit[2] - u[2]) / (v[2] - u[2]));
        out.push(hit);
      }
    }
    polygon = out;
  }
  return polygon;
}

// Trim a facet that straddles the shoreline, which can bend inward between its vertices. The outline is
// star-shaped around the origin, so its wedges (origin, vertex, next vertex) are convex and tile the island.
function shoreClip(facet, outer) {
  const [p, q, r] = facet;
  const x0 = Math.min(p[0], q[0], r[0]), x1 = Math.max(p[0], q[0], r[0]), z0 = Math.min(p[2], q[2], r[2]), z1 = Math.max(p[2], q[2], r[2]);
  const winding = Math.sign(outer[0][0] * outer[1][2] - outer[0][2] * outer[1][0]) || 1;
  const pieces = [];
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i], b = outer[(i + 1) % outer.length];
    if (Math.max(a[0], b[0], 0) < x0 || Math.min(a[0], b[0], 0) > x1 || Math.max(a[2], b[2], 0) < z0 || Math.min(a[2], b[2], 0) > z1) continue;
    const piece = convexClip(facet, [[0, 0, 0], a, b], winding);
    let area = 0;
    for (let k = 0; k < piece.length; k++) area += (piece[k][0] * piece[(k + 1) % piece.length][2] - piece[k][2] * piece[(k + 1) % piece.length][0]) * winding;
    if (area > 1e-10) pieces.push(piece);
  }
  return pieces;
}

// The grassy top of the island as a sheet of small, irregular facets that meet the cliff's top edge exactly.
function meadow(shape, outer, rand, ground, pond) {
  const spacing = .52, noise = noiseField(rand), tilt = .49, cos = Math.cos(tilt), sin = Math.sin(tilt);
  // The cliff's top edge is the shore. Shore edges are divided evenly so the facets beside them are not slivers.
  const shore = [];
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i], b = outer[(i + 1) % outer.length];
    const parts = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / (spacing * 1.3)));
    for (let k = 0; k < parts; k++) shore.push([a[0] + (b[0] - a[0]) * k / parts, a[1] + (b[1] - a[1]) * k / parts, a[2] + (b[2] - a[2]) * k / parts]);
  }
  const points = [...shore];
  if (pond) {
    points.push([pond.x, WATER_LEVEL - .16, pond.z]);
    for (const [radius, rise] of [[.62, -.105], [.94, -.021], [1.035, .032], [1.21, .075]]) {
      for (const [x, z] of pond.ring(radius)) points.push([x, WATER_LEVEL + rise, z]);
    }
  }
  const boundaryPoints = points.length;
  const xs = outer.map(([x]) => x), zs = outer.map(([, , z]) => z);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  // One point per jittered cell covers the island evenly. Which cells keep theirs drifts with the noise, so facet
  // size varies from place to place and the sheet never settles into a repeating weave.
  const least = (spacing * .36) ** 2;
  for (let x = x0 + spacing / 2; x < x1; x += spacing) {
    for (let z = z0 + spacing / 2; z < z1; z += spacing) {
      const px = x + between(-.5, .5, rand) * spacing, pz = z + between(-.5, .5, rand) * spacing;
      if (!shape.contains(px, pz, 1, .985)) continue;
      if (pond && pond.radiusAt(px, pz) < 1.27) continue;
      if (rand() > .5 + noise(px * .21 + 41.3, pz * .21 + 23.9)) continue;
      let crowded = false;
      for (let i = points.length - 1; i >= 0 && !crowded; i--) {
        // A sample farther away in one axis cannot break the minimum spacing.
        if (i >= boundaryPoints && pz - points[i][2] > spacing) continue;
        crowded = (points[i][0] - px) ** 2 + (points[i][2] - pz) ** 2 < least;
      }
      if (crowded) continue;
      const edge = Math.hypot(px / 5.83, pz / 4.15);
      const inland = 1 - THREE.MathUtils.smoothstep(edge, .57, .98);
      const broad = noise(px * .27 + 5.1, pz * .27 + 2.2);
      const fine = noise(px * .75 + 17, pz * .75 + 29) - .5;
      const height = inland * (.04 + .54 * broad ** 1.7 + .13 * fine) + between(-.011, .011, rand);
      points.push([px, height, pz]);
    }
  }
  const facets = [], tint = new THREE.Color();
  const bank = new THREE.Color(ground.frozen ? '#9ebaca' : ground.soil[1]);
  // Barycentric probes in ninths. A facet passes untrimmed only when every probe lies on the island.
  const probes = [[1, 1, 1], [7, 1, 1], [1, 7, 1], [1, 1, 7], [4, 4, 1], [4, 1, 4], [1, 4, 4]];
  for (const [a, b, c] of triangulate(points)) {
    let p = points[a], q = points[b], r = points[c];
    // Collinear shore points can leave a zero-area face behind; it has no place in the sheet.
    const cross = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
    if (Math.abs(cross) < 1e-12) continue;
    // Facets face up so lighting and shadows treat the meadow as one surface.
    if (cross < 0) [q, r] = [r, q];
    // Neighbouring facets share a tone, so light and dark patches roll across the meadow; each still shifts a little.
    // The tone is sampled on a tilted axis so its patches do not line up with the island's.
    const cx = (p[0] + q[0] + r[0]) / 3, cz = (p[2] + q[2] + r[2]) / 3;
    const tone = noise((cx * cos + cz * sin) * .48 + 13.7, (cz * cos - cx * sin) * .48 + 7.9) - .5;
    tint.set(choose(ground.grass, rand)).offsetHSL(tone * -.06, tone * .24, tone * .26 + between(-.017, .017, rand));
    if (pond) {
      const radius = pond.radiusAt(cx, cz);
      tint.lerp(bank, .70 * (1 - THREE.MathUtils.smoothstep(radius, 1.02, 1.29)));
    }
    const color = tint.clone();
    if (probes.every(([u, v, w]) => shape.contains((p[0] * u + q[0] * v + r[0] * w) / 9, (p[2] * u + q[2] * v + r[2] * w) / 9))) {
      facets.push([p, q, r, color]);
      continue;
    }
    for (const piece of shoreClip([p, q, r], outer)) {
      for (let i = 1; i < piece.length - 1; i++) {
        const [s, t, u] = [piece[0], piece[i], piece[i + 1]];
        if ((t[2] - s[2]) * (u[0] - s[0]) - (t[0] - s[0]) * (u[2] - s[2]) > 1e-12) facets.push([s, t, u, color]);
      }
    }
  }
  return facets;
}

// Index the rendered triangles so plants and trail vertices sit on the same surface the camera sees.
function surfaceHeight(facets) {
  const cellSize = .6, cells = new Map();
  for (const [a, b, c] of facets) {
    const x0 = Math.floor(Math.min(a[0], b[0], c[0]) / cellSize);
    const x1 = Math.floor(Math.max(a[0], b[0], c[0]) / cellSize);
    const z0 = Math.floor(Math.min(a[2], b[2], c[2]) / cellSize);
    const z1 = Math.floor(Math.max(a[2], b[2], c[2]) / cellSize);
    const bx = b[0] - a[0], bz = b[2] - a[2], cx = c[0] - a[0], cz = c[2] - a[2];
    const area = bx * cz - bz * cx;
    if (Math.abs(area) < 1e-12) continue;
    const inverseArea = 1 / area;
    const triangle = { a, heightB: b[1] - a[1], heightC: c[1] - a[1], bx, bz, cx, cz, inverseArea };
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const key = `${x}:${z}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(triangle);
    }
  }
  return (x, z) => {
    const key = `${Math.floor(x / cellSize)}:${Math.floor(z / cellSize)}`;
    for (const { a, heightB, heightC, bx, bz, cx, cz, inverseArea } of cells.get(key) ?? []) {
      const dx = x - a[0], dz = z - a[2];
      const u = (dx * cz - dz * cx) * inverseArea;
      const v = (bx * dz - bz * dx) * inverseArea;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return a[1] + u * heightB + v * heightC;
    }
    return 0;
  };
}

function island(shape, rand, ground, pond, route) {
  const group = new THREE.Group();
  const outer = shape.outline.map(([x, z]) => [x, between(-.025, .025, rand), z]);
  const rings = [
    [between(.96, .99, rand), -.15, .1],
    [between(.91, .97, rand), -.40, .15],
    [between(.80, .89, rand), -.83, .21],
    [between(.67, .77, rand), -1.23, .18],
    [between(.48, .61, rand), -1.52, .14],
  ];
  const levels = [outer, ...rings.map(([scale, y, variance]) => outer.map(([x, , z]) => {
    const uneven = scale + between(-.035, .035, rand);
    return [x * uneven, y + between(-variance, variance, rand), z * (uneven + between(-.025, .025, rand))];
  }))];
  const strata = [ground.soil[0], ground.soil[1], ground.soil[2], ground.soil[3], ground.soil[3]];
  const side = [];
  const shade = new THREE.Color();
  for (let j = 0; j < levels.length - 1; j++) {
    const top = levels[j], bottom = levels[j + 1];
    for (let i = 0; i < outer.length; i++) {
      const n = (i + 1) % outer.length;
      const rockTone = Math.sin(i * 1.6 + j * 2.3) * .038 + Math.sin(i * .71 - j) * .026;
      shade.set(strata[j]).offsetHSL(0, 0, rockTone);
      side.push([top[i], top[n], bottom[i], shade.clone()]);
      side.push([bottom[i], top[n], bottom[n], shade.offsetHSL(0, 0, -.024).clone()]);
    }
  }
  const soil = faceted(side, terrainMaterial);
  soil.castShadow = true;
  soil.receiveShadow = true;
  group.add(soil);

  const facets = meadow(shape, outer, rand, ground, pond);
  const { material, texture } = coatTerrain(terrainMaterial, route, ground);
  material.flatShading = false;
  const turf = smoothSheet(facets, material);
  turf.receiveShadow = true;
  group.add(turf);
  return {
    mesh: group,
    heightAt: surfaceHeight(facets),
    dispose() {
      material.dispose();
      texture.dispose();
    },
  };
}

function makeTrail(rand, shape) {
  const angle = rand() * TAU;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const phase = rand() * TAU;
  const bend = between(.10, .32, rand) * (rand() > .5 ? 1 : -1);
  const drift = between(-.18, .18, rand);
  const wander = noiseField(rand);
  const controls = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const swell = Math.sin(Math.PI * t);
    const u = drift * (1 - t * .6)
      + (Math.sin(t * Math.PI * 2.15 + phase) + .35 * Math.sin(t * Math.PI * 4.3 + phase * 1.9)) * bend * swell
      + (wander(t * 2.1 + 3.1, .5) - .5) * .14 * swell;
    const v = .94 - t * 1.88;
    const point = new THREE.Vector3((u * cos - v * sin) * 5.35, 0, (u * sin + v * cos) * 3.80);
    while (!shape.contains(point.x, point.z, 1, .955)) point.multiplyScalar(.96);
    return point;
  });
  const trail = new THREE.CatmullRomCurve3(controls, false, 'catmullrom', .42);
  return { trail, phase, wander };
}

function trailGravel(rand, ground, heightAt, shape, trail) {
  const pieces = [], shade = new THREE.Color();
  const patches = ground.frozen ? 13 : 25;
  for (let i = 0; i < patches; i++) {
    const t = .055 + .89 * (i + rand()) / patches;
    const point = trail.getPointAt(t), tangent = trail.getTangentAt(t);
    const shoulder = (rand() > .5 ? 1 : -1) * between(.05, .26, rand);
    const stones = Math.floor(between(2, 7, rand));
    for (let j = 0; j < stones; j++) {
      const across = shoulder + between(-.069, .069, rand);
      const along = between(-.13, .13, rand);
      const x = point.x + tangent.z * across + tangent.x * along;
      const z = point.z - tangent.x * across + tangent.z * along;
      if (!shape.contains(x, z, 1, .98)) continue;
      const radius = between(.012, .035, rand) * (j === 0 ? 1.6 : 1);
      const angle = rand() * TAU;
      const rim = Array.from({ length: 5 }, (_, k) => {
        const theta = angle + k / 5 * TAU, r = radius * between(.70, 1.1, rand);
        const px = x + Math.cos(theta) * r, pz = z + Math.sin(theta) * r;
        return [px, heightAt(px, pz) + .002, pz];
      });
      const crest = [x, heightAt(x, z) + radius * between(.20, .41, rand), z];
      shade.set(choose(ground.rock, rand));
      for (let k = 0; k < rim.length; k++) {
        pieces.push([crest, rim[(k + 1) % rim.length], rim[k], shade.clone().offsetHSL(0, 0, between(-.045, .035, rand))]);
      }
    }
  }
  const gravel = faceted(pieces, terrainMaterial);
  gravel.receiveShadow = true;
  return gravel;
}

function makeLandscape(shape, seed, ground) {
  const pathRandom = random(seed ^ 0x85EBCA6B);
  const route = makeTrail(pathRandom, shape);
  const pond = findPond(shape, route.trail, random(seed ^ 0x4C7529CB), home);
  const terrain = island(shape, random(seed ^ 0x9E3779B9), ground, pond, route);
  const gravel = trailGravel(pathRandom, ground, terrain.heightAt, shape, route.trail);
  const water = pond ? makePondSurface(pond, ground.frozen, terrain.heightAt, random(seed ^ 0x9EAF8F33)) : null;
  return { terrain, trail: route.trail, gravel, pond, water };
}

function pathClearance(trail, scale) {
  const route = trail.getPoints(72).map(({ x, z }) => [x * scale, z * scale]);
  return (x, z, margin = 0) => {
    const clearance = .42 * scale + margin;
    for (let i = 1; i < route.length; i++) {
      const [ax, az] = route[i - 1], [bx, bz] = route[i];
      const dx = bx - ax, dz = bz - az;
      const t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) <= clearance) return false;
    }
    return true;
  };
}

function surroundings(trail, shape, seed, scale, ground, heightAt, wind, pond) {
  let rand = random(seed);
  const group = new THREE.Group();
  const grass = [], rocks = [];
  const clearPath = pathClearance(trail, scale);
  const clear = (x, z, margin = 0, trailMargin = margin) => clearPath(x, z, trailMargin) && (!pond || (
    pond.clears(x / scale, z / scale, margin / scale) && pond.clearsLanding(x / scale, z / scale, margin / scale)
  ));
  const green = ground.blades;
  const patches = Array.from({ length: Math.floor(between(20, 34, rand)) }, () => [between(-5.3, 5.3, rand), between(-3.8, 3.8, rand), between(.7, 1.7, rand)]);
  for (let i = 0; i < Math.min(6800, 460 * scale * scale) * (ground.cover ?? 1); i++) {
    const x = between(-5.75, 5.75, rand) * scale, z = between(-4.15, 4.15, rand) * scale;
    if (!shape.contains(x, z, scale, .975) || !clear(x, z, .04, -.11 * scale)) continue;
    const lushness = patches.reduce((value, [px, pz, radius]) => {
      const distance = Math.hypot(x / scale - px, z / scale - pz);
      return Math.max(value, 1 - distance / radius);
    }, 0);
    if (rand() > .34 + lushness * .66) continue;
    for (let blade = 0; blade < Math.floor(between(2, 6, rand)); blade++) {
      const angle = rand() * TAU;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const w = between(.02, .047, rand), h = between(.075, .25, rand), lean = between(.025, .13, rand);
      const bx = x + between(-.12, .12, rand), bz = z + between(-.12, .12, rand);
      if (!shape.contains(bx, bz, scale, .975) || !clear(bx, bz, .04, -.11 * scale)) continue;
      const a = [bx - dz * w, heightAt(bx - dz * w, bz + dx * w) + .002, bz + dx * w];
      const b = [bx + dz * w, heightAt(bx + dz * w, bz - dx * w) + .002, bz - dx * w];
      const tip = [bx + dx * lean, (a[1] + b[1]) / 2 + h, bz + dz * lean];
      grass.push([a, b, tip, choose(green, rand)]);
    }
  }
  if (pond && !ground.frozen) {
    const reeds = random(seed ^ 0x40B81261);
    for (const patch of [.4, 2.45, 4.65]) {
      for (let i = 0; i < 38; i++) {
        const angle = patch + between(-.36, .36, reeds);
        const [px, pz] = pond.point(angle, between(.96, 1.18, reeds));
        if (!pond.clearsLanding(px, pz, .04)) continue;
        const x = px * scale, z = pz * scale;
        const base = Math.max(heightAt(x, z), WATER_LEVEL - .015);
        const axis = reeds() * TAU, dx = Math.cos(axis), dz = Math.sin(axis);
        const h = between(.16, .43, reeds), width = between(.009, .023, reeds), tip = between(.04, .13, reeds);
        grass.push([[x - dx * width, base, z - dz * width], [x + dx * width, base, z + dz * width],
          [x + dz * tip, base + h, z - dx * tip], choose(green, reeds)]);
      }
    }
  }
  const blades = windblownGrass(grass, wind);
  group.add(blades);

  rand = random(seed ^ 0x27D4EB2F);
  const bushColors = ground.bush;
  const rockColors = ground.rock;
  const rock = (x, z, size) => {
    if (!shape.contains(x, z, scale, .96) || !clear(x, z, size * .5)) return;
    const stone = paint(new THREE.DodecahedronGeometry(1, 0), rockColors, rand);
    stone.position.set(x, heightAt(x, z) + size * .35, z);
    stone.scale.set(size * between(.85, 1.3, rand), size * between(.57, .84, rand), size * between(.7, 1.1, rand));
    stone.rotation.set(rand() * .5, rand() * TAU, rand() * .6);
    group.add(stone);
    rocks.push([x, z, size * .82]);
  };
  for (let cluster = 0; cluster < Math.floor(between(8, 16, rand) * (ground.cover ?? 1)); cluster++) {
    const point = scatterPoint(rand, shape, clear, scale, .91);
    if (!point) continue;
    const [x, z] = point, size = between(.15, .3, rand);
    const count = Math.floor(between(2, 5, rand));
    for (let i = 0; i < count; i++) {
      const angle = rand() * TAU, reach = i ? between(.13, .34, rand) : 0;
      rock(x + Math.cos(angle) * reach, z + Math.sin(angle) * reach, size * (i ? between(.38, .76, rand) : 1));
    }
  }
  rand = random(seed ^ 0x165667B1);
  for (let cluster = 0; cluster < Math.floor(between(12, 22, rand) * (ground.cover ?? 1)); cluster++) {
    const point = scatterPoint(rand, shape, clear, scale, .9);
    if (!point) continue;
    const [x, z] = point, size = between(.18, .34, rand);
    const count = Math.floor(between(2, 5, rand));
    for (let i = 0; i < count; i++) {
      const bush = paint(new THREE.IcosahedronGeometry(1, 0), bushColors, rand);
      const r = size * between(.62, 1, rand);
      const angle = i / count * TAU + rand() * .5;
      const bx = x + Math.cos(angle) * size * .58, bz = z + Math.sin(angle) * size * .58;
      bush.scale.set(r, r * between(.64, .85, rand), r);
      bush.position.set(bx, heightAt(bx, bz) + r * .51, bz);
      bush.rotation.y = rand() * TAU;
      group.add(bush);
    }
  }
  rand = random(seed ^ 0xD3A2646C);
  const wildflowers = [];
  for (let patch = 0; patch < Math.floor(between(9, 18, rand) * (ground.blooms ?? 1)); patch++) {
    const point = scatterPoint(rand, shape, clear, scale, .9);
    if (!point) continue;
    const [x, z] = point;
    const color = choose(ground.flowers, rand);
    for (let i = 0; i < Math.floor(between(5, 13, rand)); i++) {
      const bx = x + between(-.34, .34, rand), bz = z + between(-.28, .28, rand);
      if (!shape.contains(bx, bz, scale, .97) || !clear(bx, bz, .04)) continue;
      const y = heightAt(bx, bz), h = y + between(.08, .18, rand), radius = between(.022, .04, rand);
      wildflowers.push([[bx - .009, y, bz], [bx + .009, y, bz], [bx, h, bz], '#647e3f']);
      wildflowers.push([[bx - radius, h, bz], [bx, h, bz - radius], [bx + radius, h, bz], color], [[bx + radius, h, bz], [bx, h, bz + radius], [bx - radius, h, bz], color]);
    }
  }
  const flowers = faceted(wildflowers, terrainMaterial);
  flowers.receiveShadow = true;
  group.add(flowers);
  return { mesh: group, grassMaterial: blades.material, rocks };
}

function branch(group, from, to, base, tip, rand, bark = ['#6d5033', '#795b3b', '#81623e', '#90704a']) {
  const dx = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  const mesh = paint(new THREE.CylinderGeometry(tip, base, dx.length(), 6), bark, rand);
  mesh.position.set(...from).addScaledVector(dx, .5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dx.normalize());
  group.add(mesh);
}

function radialLeaves(group, [x, y, z], length, count, colors, rand, palm) {
  const triangles = [];
  const twist = rand() * TAU;
  for (let i = 0; i < count; i++) {
    const angle = twist + i * TAU / count + between(-.19, .19, rand);
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const span = length * between(.77, 1.15, rand);
    const pitch = between(.82, 1.21, rand);
    const sections = palm ? 7 : 5;
    let prev;
    for (let j = 0; j <= sections; j++) {
      const t = j / sections;
      const radius = t * span;
      const top = y + span * pitch * (palm ? .94 * t - 1.18 * t * t : .33 * t - .18 * t * t);
      const width = span * (palm ? .19 : .26) * Math.sin(Math.PI * t) * (j % 2 === 0 ? .68 : 1);
      const ridge = [x + dx * radius, top, z + dz * radius];
      const left = [ridge[0] - dz * width, top - width * .44, ridge[2] + dx * width];
      const right = [ridge[0] + dz * width, top - width * .44, ridge[2] - dx * width];
      if (prev) {
        const [a, l, r] = prev;
        const shade = choose(colors, rand), other = choose(colors, rand);
        triangles.push([a, l, ridge, shade], [l, left, ridge, shade], [a, ridge, r, other], [r, ridge, right, other]);
      }
      prev = [ridge, left, right];
    }
  }
  const leaves = faceted(triangles, terrainMaterial);
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  group.add(leaves);
}

function treeMesh({ key, dry }, { form, colors: shades }) {
  const rand = random(hash(key));
  const group = new THREE.Group();
  group.rotation.y = rand() * TAU;
  if (dry) {
    const bark = ['#69533d', '#796149', '#887057', '#978168'];
    const h = between(1.85, 2.65, rand);
    const leanX = between(-.16, .16, rand), leanZ = between(-.1, .1, rand);
    const trunk = fraction => [leanX * fraction, h * fraction, leanZ * fraction];
    branch(group, [0, 0, 0], trunk(.55), .14, .085, rand, bark);
    branch(group, trunk(.55), trunk(1), .085, .015, rand, bark);
    for (let i = 0; i < 6; i++) {
      const fraction = .34 + i * .105;
      const from = trunk(fraction);
      const angle = i * 2.399963229728653 + between(-.25, .25, rand);
      const reach = h * (.31 - i * .026) * between(.85, 1.15, rand);
      const rise = h * (.19 - i * .012);
      const to = [from[0] + Math.cos(angle) * reach, from[1] + rise, from[2] + Math.sin(angle) * reach];
      branch(group, from, to, .055 * (1 - i * .09), .012, rand, bark);
      for (const side of [-1, 1]) {
        const root = from.map((value, axis) => value + (to[axis] - value) * .62);
        const twigAngle = angle + side * between(.55, .95, rand);
        const twigReach = reach * .48;
        const tip = [root[0] + Math.cos(twigAngle) * twigReach, root[1] + rise * .55, root[2] + Math.sin(twigAngle) * twigReach];
        branch(group, root, tip, .018, .003, rand, bark);
      }
    }
    return group;
  }
  const tint = new THREE.Color();
  const hue = between(-.018, .022, rand), lightness = between(-.043, .043, rand);
  const colors = shades.map(color => tint.set(color).offsetHSL(hue, 0, lightness).getHex());
  if (form === 'palm' || form === 'cecropia') {
    const palm = form === 'palm';
    const h = palm ? between(2.04, 2.95, rand) : between(1.45, 2.27, rand);
    const bend = between(.10, .22, rand), crown = [bend, h, -.075];
    const elbow = [bend * .38, h * .64, -.034];
    const bark = palm ? ['#8a816e', '#9e947e', '#b3a790', '#a09681'] : ['#6b654e', '#7f7960', '#8c8568'];
    branch(group, [0, 0, 0], elbow, palm ? .133 : .096, .08, rand, bark);
    branch(group, elbow, crown, .083, .06, rand, bark);
    radialLeaves(group, crown, palm ? between(.75, 1.09, rand) : between(.41, .60, rand), palm ? 9 : 6, colors, rand, palm);
    if (palm) radialLeaves(group, [bend, h + .09, -.075], .41, 4, colors, rand, true);
    else for (let i = 0; i < 3; i++) {
      const angle = i * TAU / 3;
      const tip = [Math.cos(angle) * .40 + bend, h * between(.70, .88, rand), Math.sin(angle) * .4];
      branch(group, elbow, tip, .048, .023, rand, bark);
      radialLeaves(group, tip, between(.30, .43, rand), 5, colors, rand, false);
    }
  } else if (['fir', 'japanese-cedar', 'redcedar'].includes(form)) {
    const cedar = form === 'redcedar', japanese = form === 'japanese-cedar';
    const h = cedar ? between(1.61, 2.49, rand) : between(2.40, 3.30, rand);
    const width = h * between(.17, .23, rand) * (cedar ? 1.18 : 1);
    const n = cedar ? 5 : 6;
    branch(group, [0, 0, 0], [0, h * .91, 0], width * .22, .028, rand, ['#694b37', '#79533c', '#875b42']);
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      const depth = h * (japanese ? .36 : cedar ? .32 : .39) * between(.9, 1.08, rand);
      const radius = width * (1 - (japanese ? .77 * f ** 1.43 : .73 * f));
      const layer = paint(new THREE.ConeGeometry(radius, depth, cedar ? 7 : 9), colors, rand);
      layer.position.set(between(-.024, .024, rand), h * (.14 + .51 * f) + depth / 2, between(-.024, .024, rand));
      layer.rotation.y = rand() * TAU;
      group.add(layer);
    }
  } else if (form === 'maple' || form === 'kapok' || form === 'ginkgo') {
    const ginkgo = form === 'ginkgo', kapok = form === 'kapok';
    const h = ginkgo ? between(1.72, 2.36, rand) : between(3.44, 3.82, rand);
    const spread = ginkgo ? .49 : kapok ? 1.06 : .91;
    branch(group, [0, 0, 0], [.045, h * .89, -.07], ginkgo ? .10 : .23, .043, rand);
    const levels = ginkgo ? [[.46, .59], [.43, .76], [.29, .89]] : [[.88, .66], [.65, .82], [.29, .95]];
    for (const [radius, height] of levels) {
      const count = ginkgo ? 3 : 4, offset = rand() * TAU;
      for (let i = 0; i < count; i++) {
        const a = offset + i * TAU / count;
        const reach = radius * spread * between(.78, 1.16, rand);
        const target = [Math.cos(a) * reach, h * height * between(.96, 1.04, rand), Math.sin(a) * reach];
        const clusterSize = spread * between(ginkgo ? .41 : .55, ginkgo ? .68 : .82, rand);
        branch(group, [.015, h * (height - (kapok ? .18 : .25)), 0], target, .095 * spread, .023, rand);
        const cluster = paint(new THREE.IcosahedronGeometry(clusterSize, ginkgo ? 0 : 1), colors, rand);
        cluster.position.set(...target);
        cluster.scale.set(between(1, 1.26, rand), ginkgo ? 1.10 : between(.37, .61, rand), between(.82, 1.14, rand));
        cluster.rotation.y = a;
        group.add(cluster);
      }
    }
    if (kapok) for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4;
      branch(group, [Math.cos(a) * .42, .03, Math.sin(a) * .42], [0, h * .30, 0], .125, .057, rand);
    }
  } else if (form === 'pine') {
    const h = between(2.05, 3.18, rand), spread = between(.84, 1.21, rand);
    branch(group, [0, 0, 0], [.025, h * .89, -.035], .12 * spread, .032, rand);
    const tierCount = rand() > .5 ? 4 : 3;
    for (let tier = 0; tier < tierCount; tier++) {
      const fraction = tier / (tierCount - 1);
      const radius = spread * h * .254 * (1 - fraction * .56);
      const depth = h * between(.41, .47, rand);
      const crown = paint(new THREE.ConeGeometry(radius, depth, 7), colors, rand);
      crown.position.set(between(-.045, .045, rand), h * (.21 + fraction * .34) + depth / 2, between(-.045, .045, rand));
      crown.rotation.y = rand() * TAU;
      group.add(crown);
    }
  } else if (form === 'oak') {
    const h = between(3.42, 3.75, rand), spread = between(1.02, 1.16, rand);
    branch(group, [0, 0, 0], [.055, h * .66, -.045], .225, .067, rand);
    for (const [x, y, z, r] of [[0, .79, 0, .99], [-.67, .69, .24, .77], [.65, .72, -.14, .8], [.15, .65, .67, .74], [-.16, .73, -.63, .74], [.33, .88, .12, .71], [-.36, .85, -.23, .66]]) {
      const target = [x * spread, y * h, z * spread];
      branch(group, [.04, h * .33, -.02], target, .095, .027, rand);
      const cluster = paint(new THREE.IcosahedronGeometry(r * spread, 1), colors, rand);
      cluster.position.set(...target);
      cluster.scale.set(between(.95, 1.15, rand), between(.86, 1.13, rand), between(.94, 1.13, rand));
      cluster.rotation.set(rand(), rand() * TAU, rand());
      group.add(cluster);
    }
  } else if (form === 'acacia') {
    const h = between(1.9, 2.7, rand), spread = between(.85, 1.12, rand);
    branch(group, [0, 0, 0], [.05, h * .8, -.04], .1, .04, rand, ['#7a6648', '#8b7653', '#9a8260']);
    const canopy = paint(new THREE.IcosahedronGeometry(spread, 1), colors, rand);
    canopy.scale.set(between(1.05, 1.32, rand), between(.22, .32, rand), between(.95, 1.2, rand));
    canopy.position.set(between(-.06, .06, rand), h * .82, between(-.06, .06, rand));
    canopy.rotation.y = rand() * TAU;
    group.add(canopy);
    const tuft = paint(new THREE.IcosahedronGeometry(spread * .42, 0), colors, rand);
    tuft.scale.y = between(.5, .7, rand);
    tuft.position.set(between(-.04, .04, rand), h * .96, between(-.04, .04, rand));
    group.add(tuft);
  } else if (form === 'baobab') {
    const h = between(2.1, 2.8, rand);
    const bark = ['#8a7f6b', '#9b9079', '#a89d86'];
    branch(group, [0, 0, 0], [0, h * .68, 0], .24, .15, rand, bark);
    const count = Math.floor(between(3, 5, rand));
    for (let i = 0; i < count; i++) {
      const angle = i / count * TAU + rand() * .6;
      const reach = between(.2, .36, rand);
      const top = [Math.cos(angle) * reach, h * (.66 + between(.08, .18, rand)), Math.sin(angle) * reach];
      branch(group, [0, h * .64, 0], top, .09, .04, rand, bark);
      const blob = paint(new THREE.IcosahedronGeometry(h * .18, 1), colors, rand);
      blob.position.set(...top);
      blob.scale.set(between(.9, 1.2, rand), between(.8, 1.1, rand), between(.9, 1.2, rand));
      group.add(blob);
    }
  } else if (form === 'eucalyptus') {
    const h = between(2.6, 3.6, rand);
    branch(group, [0, 0, 0], [.03, h * .82, -.02], .08, .03, rand, ['#c9c4b4', '#d6d1c2', '#e0dccd']);
    const crown = paint(new THREE.IcosahedronGeometry(h * .24, 1), colors, rand);
    crown.position.set(between(-.05, .05, rand), h * .78, between(-.05, .05, rand));
    crown.scale.set(between(.9, 1.15, rand), between(.7, .95, rand), between(.9, 1.15, rand));
    group.add(crown);
    for (let i = 0; i < 3; i++) {
      const angle = i / 3 * TAU + rand() * TAU;
      const clump = paint(new THREE.IcosahedronGeometry(h * .12, 0), colors, rand);
      clump.position.set(Math.cos(angle) * h * .18, h * (.6 + between(-.05, .14, rand)), Math.sin(angle) * h * .18);
      clump.scale.y = between(.6, .9, rand);
      group.add(clump);
    }
  } else if (form === 'birch') {
    const h = between(1.8, 2.6, rand), spread = between(.5, .7, rand);
    branch(group, [0, 0, 0], [.02, h * .8, -.01], .06, .02, rand, ['#e8e6de', '#f2f0e8', '#dcdad2']);
    const crown = paint(new THREE.IcosahedronGeometry(spread, 1), colors, rand);
    crown.position.set(between(-.04, .04, rand), h * .72, between(-.04, .04, rand));
    crown.scale.set(between(.95, 1.2, rand), between(1, 1.3, rand), between(.95, 1.2, rand));
    crown.rotation.y = rand() * TAU;
    group.add(crown);
    const tip = paint(new THREE.IcosahedronGeometry(spread * .5, 0), colors, rand);
    tip.position.set(between(-.02, .02, rand), h * .95, between(-.02, .02, rand));
    tip.scale.y = between(.8, 1.1, rand);
    group.add(tip);
  } else {
    const h = between(1.45, 2.53, rand), spread = between(.80, 1.14, rand);
    branch(group, [0, 0, 0], [0, h * .78, 0], .095, .024, rand);
    const crown = paint(new THREE.IcosahedronGeometry(1, 1), colors, rand);
    crown.scale.set(h * .186 * spread, h * .465, h * .178 * spread);
    crown.position.y = h * .55;
    crown.rotation.z = between(-.1, .1, rand);
    group.add(crown);
    const tip = paint(new THREE.IcosahedronGeometry(1, 0), colors, rand);
    tip.scale.set(h * .13 * spread, h * .29, h * .128 * spread);
    tip.position.set(.02, h * .765, -.02);
    group.add(tip);
  }
  return group;
}

function animalMesh({ form }) {
  const model = new THREE.Group();
  const body = new THREE.Group();
  model.add(body);
  const legs = [];
  let neck;
  const rand = random(hash(`grove-${form}`));
  const part = (colors, position, scale, detail = 1, parent = body) => {
    const mesh = paint(new THREE.IcosahedronGeometry(1, detail), colors, rand);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  };
  const leg = (colors, hip, footprint, radius, pad, offset, bend = 1, toes = colors) => {
    const upper = paint(new THREE.CylinderGeometry(radius, radius * .70, 1, 6), colors, rand);
    const lower = paint(new THREE.CylinderGeometry(radius * .70, radius * .47, 1, 6), colors, rand);
    const foot = part(toes, [0, 0, 0], pad, 1, model);
    model.add(upper, lower);
    const rest = new THREE.Vector2(...footprint);
    const pose = legPose(upper, lower, foot, new THREE.Vector3(...hip), rest, bend);
    pose(rest.x, 0, rest.y, 0, body);
    legs.push({ pose, rest, offset });
  };
  const walkingLeg = (side, front) => (side < 0 ? 0 : .5) + (front ? .75 : 0);

  // All models face local +Z. Each species has its own silhouette.
  const white = ['#f6f1e3', '#e0ddd0'];
  const black = ['#29282e', '#3a3840'];
  if (form === 'rabbit') {
    const fur = ['#d8c9ae', '#e1d3bb', '#e8dcc8', '#d0bea2'];
    const cream = ['#f1e6d4', '#e9dcc8'];
    const pink = ['#c9928c', '#d8a7a0'];
    part(fur, [0, .24, -.04], [.23, .23, .30]);
    part(fur, [0, .42, .20], [.18, .18, .17]);
    for (const side of [-1, 1]) {
      part(fur, [side * .105, .68, .16], [.065, .25, .055]).rotation.z = -side * .14;
      part(pink, [side * .105, .69, .208], [.032, .17, .012]).rotation.z = -side * .14;
      leg(fur, [side * .15, .20, -.10], [side * .15, -.14], .078, [.075, .040, .12], 0, 1, cream);
      leg(fur, [side * .095, .21, .16], [side * .092, .20], .044, [.05, .035, .08], .24, -1, cream);
      part(['#493c35'], [side * .105, .46, .328], [.021, .025, .015], 0);
    }
    part(cream, [0, .37, .34], [.10, .065, .055]);
    part(pink, [0, .40, .39], [.026, .019, .015], 0);
    part(cream, [0, .24, -.34], [.095, .095, .09]);
  } else if (form === 'skunk') {
    part(black, [0, .24, -.03], [.22, .20, .33]);
    part(black, [0, .23, .25], [.15, .14, .17]);
    part(black, [0, .18, .39], [.075, .065, .09]);
    part(white, [0, .33, .30], [.033, .048, .105]);
    part(black, [0, .52, -.37], [.14, .37, .16]).rotation.x = -.35;
    part(white, [0, .63, -.32], [.085, .25, .093]).rotation.x = -.35;
    for (const side of [-1, 1]) {
      part(white, [side * .104, .395, -.045], [.055, .054, .29]);
      part(black, [side * .105, .34, .23], [.052, .06, .042]);
      part(white, [side * .106, .26, .364], [.017, .017, .012], 0);
      for (const front of [false, true]) {
        const z = front ? .17 : -.20;
        leg(black, [side * .137, .21, z], [side * .147, z], .055, [.055, .036, .081], walkingLeg(side, front), front ? -1 : 1);
      }
    }
  } else if (form === 'crane') {
    part(white, [0, .43, -.07], [.14, .125, .24]);
    for (const side of [-1, 1]) {
      part(white, [side * .093, .46, -.10], [.068, .083, .19]).rotation.x = .12;
      part(black, [side * .081, .42, -.245], [.069, .068, .12]).rotation.x = .22;
      const x = side * .051;
      leg(black, [x, .39, -.035], [x, -.049], .022, [.023, .017, .078], side < 0 ? 0 : .5, -1);
    }
    neck = new THREE.Group();
    neck.position.set(0, .45, .08);
    body.add(neck);
    branch(neck, [0, 0, 0], [0, .21, .08], .064, .038, rand, black);
    branch(neck, [0, .21, .08], [0, .36, .05], .04, .042, rand, black);
    part(white, [0, .37, .075], [.072, .061, .085], 1, neck);
    part(['#c33e37'], [0, .418, .083], [.047, .027, .055], 1, neck);
    branch(neck, [0, .355, .137], [0, .34, .295], .033, .002, rand, ['#8e8055', '#a99664']);
    for (const side of [-1, 1]) part(black, [side * .06, .382, .115], [.013, .013, .013], 0, neck);
  } else if (form === 'frog') {
    const green = ['#499942', '#64b354', '#7bc35c'];
    const orange = ['#e47730', '#f09636'];
    part(['#e3edaa'], [0, .19, .08], [.24, .15, .31]);
    part(green, [0, .27, -.05], [.26, .18, .32]);
    part(green, [0, .28, .18], [.31, .145, .19]);
    for (const side of [-1, 1]) {
      part(['#467aab', '#598bb8'], [side * .23, .13, -.03], [.085, .09, .18]);
      leg(green, [side * .24, .20, -.13], [side * .32, -.12], .095, [.075, .029, .104], 0, 1, orange);
      leg(green, [side * .21, .18, .18], [side * .25, .26], .054, [.065, .025, .078], .21, -1, orange);
      part(green, [side * .19, .388, .213], [.12, .114, .10]);
      part(['#d34228', '#ed5631'], [side * .20, .407, .286], [.087, .085, .055]);
      part(black, [side * .20, .408, .337], [.042, .058, .012]);
    }
  } else if (form === 'elephant') {
    const grey = ['#8f8f95', '#9b9ba0', '#a7a7ac', '#85858b'];
    const light = ['#b6b6ba', '#c3c3c7'];
    const tusk = ['#f2ecdc', '#e6e0cf'];
    part(grey, [0, .34, 0], [.38, .32, .52]);
    part(grey, [0, .52, .30], [.22, .20, .19]);
    part(grey, [0, .30, -.36], [.16, .18, .12]);
    for (const side of [-1, 1]) {
      part(grey, [side * .30, .46, .02], [.14, .18, .03]).rotation.z = -side * .08;
      part(light, [side * .30, .46, .02], [.09, .12, .02]).rotation.z = -side * .08;
      for (const front of [false, true]) {
        const z = front ? .17 : -.22, x = side * (front ? .17 : .155);
        leg(grey, [x, .28, z], [x, z], .094, [.079, .052, .083], walkingLeg(side, front), front ? -1 : 1);
      }
    }
    branch(body, [0, .46, .44], [0, .22, .80], .05, .022, rand, grey);
    for (const side of [-1, 1]) part(tusk, [side * .06, .42, .44], [.02, .035, .10], 0);
    for (const side of [-1, 1]) part(black, [side * .09, .56, .46], [.013, .013, .013], 0);
    part(grey, [0, .42, -.52], [.03, .06, .02], 0);
  } else if (form === 'kangaroo') {
    const fur = ['#b0895a', '#c0986a', '#cfa878', '#a07c50'];
    const cream = ['#e2d2b6', '#e9dcc4'];
    part(fur, [0, .40, -.06], [.24, .34, .30]);
    part(fur, [0, .62, .06], [.16, .18, .16]);
    part(cream, [0, .32, -.26], [.13, .16, .12]);
    for (const side of [-1, 1]) {
      leg(fur, [side * .14, .33, -.08], [side * .13, .065], .086, [.058, .035, .15], 0);
      part(fur, [side * .16, .48, .18], [.05, .10, .04]);
      part(fur, [side * .14, .68, .02], [.035, .10, .03]).rotation.z = -side * .1;
    }
    branch(body, [0, .34, -.32], [0, .16, -.72], .07, .015, rand, fur);
    for (const side of [-1, 1]) part(black, [side * .06, .64, .20], [.011, .011, .011], 0);
  } else if (form === 'polar-bear') {
    const fur = ['#eeeae1', '#f4f1e8', '#f7f5ed', '#e4dfd5'];
    const shadowFur = ['#dcd8ce', '#e4e0d6', '#ede8de'];
    const pads = ['#473e3b', '#64554a'];
    part(fur, [0, .375, -.07], [.305, .265, .53], 2);
    part(fur, [0, .423, .208], [.286, .257, .306], 2);
    part(fur, [0, .37, -.38], [.255, .216, .225], 2);
    part(shadowFur, [0, .235, -.10], [.245, .135, .37]);
    part(fur, [0, .386, -.576], [.069, .064, .074]);
    neck = new THREE.Group();
    neck.position.set(0, .454, .295);
    body.add(neck);
    part(fur, [0, .002, .139], [.185, .132, .235], 2, neck).rotation.x = .18;
    part(fur, [0, .023, .294], [.141, .116, .183], 2, neck).rotation.x = .07;
    part(fur, [0, -.024, .417], [.098, .075, .132], 2, neck);
    part(shadowFur, [0, -.057, .404], [.088, .045, .121], 1, neck);
    part(black, [0, -.005, .532], [.057, .038, .026], 1, neck);
    for (const side of [-1, 1]) {
      for (const front of [false, true]) {
        const z = front ? .224 : -.31, x = side * (front ? .178 : .164);
        leg(fur, [x, front ? .357 : .315, z], [x * 1.12, z], front ? .106 : .119,
          [.091, .043, .115], walkingLeg(side, front), front ? -1 : 1, shadowFur);
      }
      part(fur, [side * .103, .109, .228], [.048, .05, .04], 1, neck).rotation.z = -side * .22;
      part(pads, [side * .11, .113, .253], [.025, .030, .015], 1, neck);
      part(black, [side * .118, .042, .386], [.017, .014, .012], 1, neck);
      part(['#ece0ca'], [side * .122, .047, .393], [.005, .005, .004], 0, neck);
    }
  }

  // Keep the same overall size as the original rabbit without stretching silhouettes.
  const bounds = new THREE.Box3().setFromObject(model, true);
  const { x, y, z } = bounds.getSize(new THREE.Vector3());
  const scale = (form === 'polar-bear' ? 1.26 : .92) / Math.max(x, y, z);
  model.scale.setScalar(scale);
  model.position.y = -bounds.min.y * scale;
  return { mesh: new THREE.Group().add(model), model, body, legs, form, neck };
}

function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 2, 64, 64, 63);
  gradient.addColorStop(0, 'rgba(31, 45, 17, .34)');
  gradient.addColorStop(.42, 'rgba(43, 55, 30, .24)');
  gradient.addColorStop(.72, 'rgba(48, 63, 35, .11)');
  gradient.addColorStop(1, 'rgba(48, 63, 35, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function positionTrees(trees, scale, clear, shape) {
  const positions = new Map();
  const planted = [];
  for (const { key, spot } of trees) {
    const rand = random(hash(`${key}:${spot ?? 'wild'}`));
    const offset = rand() * TAU;
    let best = [0, 0], gap = -1;
    for (let i = 0; i < 150; i++) {
      // A random start plus a golden-angle spiral gives even coverage without a grid.
      const angle = offset + i * 2.399963229728653 + between(-.32, .32, rand);
      const radius = Math.sqrt((i + .5) / 150) * between(.76, .94, rand);
      const point = [Math.cos(angle) * 5.45 * radius * scale, Math.sin(angle) * 3.86 * radius * scale];
      if (!shape.contains(...point, scale, .91) || !clear(...point, .18)) continue;
      const distance = planted.reduce((nearest, other) => Math.min(nearest, Math.hypot(other[0] - point[0], other[1] - point[1])), 3 * scale);
      if (distance > gap) { best = point; gap = distance; }
      if (distance > 1.62 && i > 24) break;
    }
    positions.set(key, best);
    planted.push(best);
  }
  return positions;
}

export function createForest(container) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
  catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.domElement.setAttribute('role', 'img');
  const describeAnimal = ({ name }) => {
    const features = pond ? 'a flock of birds, and a pond' : 'and a flock of birds';
    renderer.domElement.setAttribute('aria-label', `Interactive 3D grove with your trees, ${name}, ${features}`);
  };
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, .1, 10000);
  camera.position.copy(home);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(focus);
  controls.enableDamping = true;
  controls.dampingFactor = .09;
  controls.enablePan = true;
  controls.rotateSpeed = .55;
  controls.minZoom = .66;
  controls.maxZoom = 2.65;
  controls.minPolarAngle = .32;
  controls.maxPolarAngle = 1.37;
  controls.update();

  const hemi = new THREE.HemisphereLight('#fff4dc', '#3f4a2d', .48);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe9bd', 3.45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 24 });
  sun.shadow.normalBias = .035;
  sun.shadow.bias = -.00035;
  sun.shadow.radius = 2;
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#e9e6d6', .1);
  fill.position.set(5, 3.2, -4.2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#fff6e8', 1.35);
  rim.position.set(-6.5, 4.5, -7.5);
  scene.add(rim);
  scene.background = new THREE.Color('#f6f4e9');

  let seed = groveSeed();
  let shape = islandShape(random(seed));
  let groundTheme = regionFor(DEFAULT_REGION).ground ?? DEFAULT_GROUND;
  let { terrain, trail, gravel, pond, water } = makeLandscape(shape, seed, groundTheme);
  const ground = new THREE.Group();
  ground.add(terrain.mesh, gravel);
  if (water) ground.add(water.mesh);
  let landScale = 1;
  const groundHeight = (x, z) => terrain.heightAt(x / landScale, z / landScale);
  const walkHeight = (x, z) => groundHeight(x, z) + .005;
  const clearPond = (x, z, margin) => !pond || (
    pond.clears(x / landScale, z / landScale, margin / landScale)
    && pond.clearsLanding(x / landScale, z / landScale, margin / landScale)
  );
  const wind = {
    time: { value: 0 },
    strength: { value: 0 },
    direction: { value: new THREE.Vector2(.90, .43).normalize() },
  };
  let decor = surroundings(trail, shape, seed ^ 0xC2B2AE35, landScale, groundTheme, groundHeight, wind, pond);
  const birds = createFlock();
  scene.add(ground, decor.mesh, birds.mesh);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let animalProfile = regionFor(DEFAULT_REGION).animal;
  let animal = animalMesh(animalProfile);
  scene.add(animal.mesh);
  describeAnimal(animalProfile);
  let walk, animalLayout = null;
  function resetAnimalTrail(trees = [], startAt) {
    const nearStart = trail.getPointAt(.10).dot(home) > trail.getPointAt(.90).dot(home);
    const canWalk = (x, z) => shape.contains(x, z, landScale, .95)
      && clearPond(x, z, .31)
      && trees.every(([tx, tz]) => (x - tx) ** 2 + (z - tz) ** 2 > .43 ** 2)
      && decor.rocks.every(([rx, rz, r]) => (x - rx) ** 2 + (z - rz) ** 2 > (r + .16) ** 2);
    walk = createAnimalWalk(trail, landScale, walkHeight, canWalk, nearStart, startAt);
    walk(animal, 0, reducedMotion.matches);
  }
  resetAnimalTrail();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 11.8), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(.36, -1.65, .27);
  scene.add(shadow);

  const sunBase = new THREE.Vector3();
  const iceSky = new THREE.Color('#b9d5ed');
  const iceNight = new THREE.Color('#1e3453');
  const iceLight = new THREE.Color('#e3efff');
  const iceBounce = new THREE.Color('#90adc8');
  const iceTint = new THREE.Color();
  let weather = null; // { cloud: 0–100, code: WMO weather code }
  function weatherProfile() {
    if (!weather) return null;
    const cloud = THREE.MathUtils.clamp((weather.cloud ?? 0) / 100, 0, 1);
    const code = weather.code ?? 0;
    const storm = code >= 95;
    const rain = storm || (code >= 51 && code <= 67) || (code >= 80 && code <= 82);
    const snow = (code >= 71 && code <= 77) || (code >= 85 && code <= 86);
    const fog = code >= 45 && code <= 48;
    const overcast = code === 3;
    // Thicker clouds and precipitation close the sky in and soften the sun.
    const dim = THREE.MathUtils.clamp(cloud * 0.65 + (rain ? 0.25 : 0) + (fog ? 0.25 : 0) + (storm ? 0.1 : 0), 0, 0.92);
    const greyness = THREE.MathUtils.clamp(cloud * 0.45 + (overcast ? 0.15 : 0) + (fog ? 0.5 : 0) + (rain ? 0.25 : 0), 0, 1);
    return { cloud, rain, snow, fog, dim, greyness };
  }
  function applyLighting(hours, scale) {
    const light = lightingFor(hours);
    if (groundTheme.frozen) {
      const daylight = THREE.MathUtils.smoothstep(light.sunI, .45, 2.45);
      light.sky.lerp(iceTint.copy(iceNight).lerp(iceSky, daylight), .72);
      light.sun.lerp(iceLight, .65);
      light.hemiSky.lerp(iceLight, daylight * .48);
      light.hemiGround.lerp(iceBounce, daylight * .55);
    }
    const wx = weatherProfile();
    if (wx) {
      const grey = new THREE.Color('#b8b6aa');
      light.sky.lerp(grey, wx.greyness);
      light.hemiSky.lerp(grey, wx.greyness * 0.85);
      if (wx.snow) {
        const white = new THREE.Color('#f0f4f4');
        light.sky.lerp(white, 0.4);
        light.hemiSky.lerp(white, 0.35);
      }
      light.sunI *= 1 - wx.dim;
      light.hemi *= 1 + wx.cloud * 0.25;
    }
    hemi.color.copy(light.hemiSky);
    hemi.groundColor.copy(light.hemiGround);
    hemi.intensity = light.hemi;
    sun.color.copy(light.sun);
    sun.intensity = light.sunI;
    fill.intensity = light.fill;
    rim.intensity = light.rim;
    scene.background.copy(light.sky);
    sunBase.fromArray(light.position);
    sun.position.copy(sunBase).multiplyScalar(scale);
  }
  applyLighting(hoursNow(), landScale);
  const lightingTimer = setInterval(() => {
    applyLighting(hoursNow(), landScale);
    dirty = true;
    request();
  }, 30_000);

  function rebuildGround() {
    const dispose = node => node.traverse(child => child.geometry?.dispose());
    dispose(ground);
    terrain.dispose();
    water?.dispose();
    decor.mesh.removeFromParent();
    dispose(decor.mesh);
    decor.grassMaterial.dispose();
    ({ terrain, trail, gravel, pond, water } = makeLandscape(shape, seed, groundTheme));
    ground.clear();
    ground.add(terrain.mesh, gravel);
    if (water) ground.add(water.mesh);
    ground.scale.set(landScale, 1, landScale);
    decor = surroundings(trail, shape, seed ^ 0xC2B2AE35, landScale, groundTheme, groundHeight, wind, pond);
    scene.add(decor.mesh);
    describeAnimal(animalProfile);
    animalLayout = null;
  }

  const planted = new Map();
  let lastTrees = [];
  let lastRegion = DEFAULT_REGION;
  let frame = 0, previous = 0, lastRender = 0, dirty = true;
  let flightTime = 0;
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(time) {
    frame = 0;
    const step = Math.min(.045, (time - previous) / 1000);
    previous = time;
    const reduced = reducedMotion.matches;
    const strength = wind.strength.value;
    const direction = wind.direction.value;
    if (!reduced) {
      wind.time.value += step * (.65 + strength);
      flightTime += step;
      walk(animal, step, false);
    }
    water?.update(flightTime, strength, reduced);
    birds.update(flightTime, landScale, strength, reduced);
    let growing = false;
    for (const [key, tree] of planted) {
      if (tree.userData.size && tree.userData.growAt > time && !reduced) {
        growing = true;
        continue;
      }
      if (Math.abs(tree.scale.x - tree.userData.size) > .001) {
        tree.scale.setScalar(THREE.MathUtils.damp(tree.scale.x, tree.userData.size, 5, step));
        growing = true;
      } else if (tree.userData.size === 0) {
        tree.removeFromParent();
        tree.traverse(child => child.geometry?.dispose());
        planted.delete(key);
        continue;
      }
      const { phase, speed, sway } = tree.userData.wind;
      const distance = tree.position.x * direction.x + tree.position.z * direction.y;
      const gust = .7 + .28 * Math.sin(wind.time.value * 1.8 - distance * 1.45) + .1 * Math.sin(wind.time.value * speed + phase);
      const bend = strength * sway * gust;
      tree.rotation.z = -direction.x * bend;
      tree.rotation.x = direction.y * bend;
    }
    const moved = controls.update();
    const animating = !reduced;
    if (dirty || moved || growing || (animating && time - lastRender > 1000 / 30)) {
      renderer.render(scene, camera);
      lastRender = time;
    }
    dirty = false;
    if (moved || growing || animating) request();
  }
  controls.addEventListener('change', () => { dirty = true; request(); });
  reducedMotion.addEventListener('change', () => {
    walk(animal, 0, reducedMotion.matches);
    if (reducedMotion.matches) for (const tree of planted.values()) {
      tree.scale.setScalar(tree.userData.size);
    }
    dirty = true;
    request();
  });
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    const ar = width / height;
    const h = Math.max(8.95 * (.22 + .78 * landScale), 13.05 * landScale / ar);
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.left = -h * ar / 2;
    camera.right = h * ar / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    dirty = true;
    request();
  };
  new ResizeObserver(resize).observe(container);
  resize();

  const api = {
    update(trees, animate = true, region = DEFAULT_REGION, treeDelay = 0) {
      lastTrees = trees;
      lastRegion = region;
      const selectedRegion = regionFor(region);
      const species = selectedRegion.trees;
      if (selectedRegion.animal !== animalProfile) {
        animal.mesh.removeFromParent();
        animal.mesh.traverse(child => child.geometry?.dispose());
        animalProfile = selectedRegion.animal;
        animal = animalMesh(animalProfile);
        scene.add(animal.mesh);
        walk(animal, 0, reducedMotion.matches);
        describeAnimal(animalProfile);
      }
      const nextGround = selectedRegion.ground ?? DEFAULT_GROUND;
      const groundChanged = nextGround !== groundTheme;
      if (groundChanged) groundTheme = nextGround;
      const nextScale = Math.max(1, Math.sqrt((trees.length + 6) / 18));
      const scaleChanged = nextScale !== landScale;
      if (scaleChanged) {
        camera.position.sub(controls.target).multiplyScalar(nextScale / landScale).add(controls.target);
        landScale = nextScale;
        shadow.scale.set(landScale, landScale, 1);
        shadow.position.set(.36 * landScale, -1.65, .27 * landScale);
        applyLighting(hoursNow(), landScale);
        const range = 8 * landScale;
        Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range, far: 24 * landScale });
        sun.shadow.camera.updateProjectionMatrix();
      }
      if (scaleChanged || groundChanged) {
        rebuildGround();
        if (groundChanged) applyLighting(hoursNow(), landScale);
        if (scaleChanged) resize();
      }
      const clearTrail = pathClearance(trail, landScale);
      const positions = positionTrees(trees, landScale, (x, z, margin) => (
        clearTrail(x, z, margin) && clearPond(x, z, margin + .20)
      ), shape);
      const placements = [...positions.values()];
      const layout = JSON.stringify(placements);
      if (layout !== animalLayout) {
        resetAnimalTrail(placements, animalLayout === null ? undefined : animal.mesh.position);
        animalLayout = layout;
      }
      for (const tree of planted.values()) tree.userData.size = 0;
      for (const spec of trees) {
        const [x, z] = positions.get(spec.key);
        const size = spec.type === 'goal' ? .49 + .65 * Math.pow(spec.progress, .78) : 1;
        let tree = planted.get(spec.key);
        const profile = species[spec.type];
        if (tree && (tree.userData.profile !== profile || tree.userData.dry !== Boolean(spec.dry))) {
          tree.removeFromParent();
          tree.traverse(child => child.geometry?.dispose());
          tree = undefined;
        }
        if (!tree) {
          tree = treeMesh(spec, profile);
          const variation = random(hash(`${spec.key}:forest-character`));
          tree.userData.profile = profile;
          tree.userData.dry = Boolean(spec.dry);
          tree.userData.growAt = performance.now() + treeDelay;
          tree.userData.variation = between(.88, 1.12, variation);
          tree.userData.wind = {
            phase: variation() * TAU,
            speed: between(.55, 1.05, variation),
            sway: between(.09, .18, variation),
          };
          tree.scale.setScalar(animate && !reducedMotion.matches ? .04 : size * tree.userData.variation);
          scene.add(tree);
          planted.set(spec.key, tree);
        }
        tree.position.set(x, groundHeight(x, z) + .006, z);
        tree.userData.size = size * tree.userData.variation;
        if (reducedMotion.matches) tree.scale.setScalar(tree.userData.size);
      }
      if (reducedMotion.matches) for (const tree of planted.values()) if (!tree.userData.size) tree.scale.setScalar(0);
      dirty = true;
      request();
    },
    setWind(strength) {
      wind.strength.value = THREE.MathUtils.clamp(strength, 0, 1);
      dirty = true;
      request();
    },
    setWeather(profile) {
      weather = profile ?? null;
      applyLighting(hoursNow(), landScale);
      dirty = true;
      request();
    },
    zoom(direction) {
      camera.zoom = THREE.MathUtils.clamp(camera.zoom * (direction > 0 ? 1.17 : 1 / 1.17), controls.minZoom, controls.maxZoom);
      camera.updateProjectionMatrix();
      dirty = true;
      request();
    },
    reset() {
      camera.position.copy(home).sub(focus).multiplyScalar(landScale).add(focus);
      camera.zoom = 1;
      camera.updateProjectionMatrix();
      controls.target.copy(focus);
      controls.update();
      dirty = true;
      request();
    },
    reshuffle() {
      seed = newSeed();
      try { localStorage.setItem(LANDSCAPE_KEY, String(seed)); } catch {}
      shape = islandShape(random(seed));
      rebuildGround();
      api.update(lastTrees, false, lastRegion);
    },
  };
  return api;
}
