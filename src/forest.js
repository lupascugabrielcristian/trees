import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DEFAULT_REGION, regionFor } from './regions.js';

const TAU = Math.PI * 2;
const home = new THREE.Vector3(10, 8.1, 13);
const focus = new THREE.Vector3(0, 0.57, 0);
const slots = [
  [-2.7, 0.6], [2.5, -2.55], [-0.8, 2.95], [2.6, 1.05], [-1.6, -2.95],
  [4.17, 0.12], [-3, 2.25], [-3.05, -1.65], [-4.48, -0.21], [3.8, -1.34],
  [-0.65, -2.13], [0.08, -0.88],
];
const bound = [1.02, 1.05, .93, 1.02, .91, .95, 1.01, .98, 1.03, 1.07, .94, 1.02, .98, .97, 1.04, .96, 1, .96];
const palette = {
  grass: ['#91a755', '#8ca256', '#9aae61', '#a0b16a', '#a3b76c', '#96a95d', '#8da357', '#9eae61', '#a7b975'],
  rim: ['#647d42', '#738b49', '#7d9151', '#829550'],
  upper: ['#98794e', '#9f7f54', '#ac8b5d', '#ad8c61', '#95744a', '#a8875d'],
  middle: ['#8d6948', '#9c7651', '#a07a55', '#aa835d', '#93704c'],
  bottom: ['#795a42', '#8c6648', '#946d4c', '#a07853', '#886349'],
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
const flatMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
const terrainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide });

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

function island() {
  const rand = random(7345);
  const group = new THREE.Group();
  const outer = bound.map((radius, i) => {
    const a = i / bound.length * TAU + .08;
    return [Math.cos(a) * radius * 5.83, between(-.025, .025, rand), Math.sin(a) * radius * 4.15];
  });
  const rings = [[.98, -.15, .1], [.96, -.40, .13], [.87, -.83, .19], [.74, -1.23, .16], [.57, -1.52, .12]];
  const levels = [outer, ...rings.map(([scale, y, variance]) => outer.map(([x, , z]) => [x * (scale + between(-.025, .025, rand)), y + between(-variance, variance, rand), z * scale + between(-.11, .11, rand)]))];
  const strata = [palette.rim, palette.upper, palette.middle, palette.bottom, palette.bottom];
  const side = [];
  for (let j = 0; j < levels.length - 1; j++) {
    const top = levels[j], bottom = levels[j + 1];
    for (let i = 0; i < outer.length; i++) {
      const n = (i + 1) % outer.length;
      side.push([top[i], top[n], bottom[i], choose(strata[j], rand)], [bottom[i], top[n], bottom[n], choose(strata[j], rand)]);
    }
  }
  const soil = faceted(side, terrainMaterial);
  soil.castShadow = true;
  soil.receiveShadow = true;
  group.add(soil);

  const meadow = [];
  const inside = outer.map(([x, , z]) => [x * between(.59, .72, rand), between(-.028, .03, rand), z * between(.60, .71, rand)]);
  const core = outer.map(([x, , z]) => [x * between(.25, .38, rand), between(-.024, .029, rand), z * between(.27, .39, rand)]);
  for (const [a, b] of [[outer, inside], [inside, core]]) {
    for (let i = 0; i < a.length; i++) {
      const n = (i + 1) % a.length;
      meadow.push([a[i], b[i], a[n], choose(palette.grass, rand)], [b[i], b[n], a[n], choose(palette.grass, rand)]);
    }
  }
  for (let i = 0; i < core.length; i++) meadow.push([core[i], [0, 0, 0], core[(i + 1) % core.length], choose(palette.grass, rand)]);
  const turf = faceted(meadow, terrainMaterial);
  turf.receiveShadow = true;
  group.add(turf);
  return group;
}

function makePath() {
  const rand = random(749);
  const trail = new THREE.CatmullRomCurve3([
    [3.35, 3.12], [2.55, 2.72], [1.52, 2.54], [.36, 2.39], [-.44, 1.83], [-.41, 1.16], [.19, .65],
    [1.02, .27], [1.56, -.61], [1.38, -1.65], [1.2, -2.78], [1.52, -3.76],
  ].map(([x, z]) => new THREE.Vector3(x, .041, z)));
  const pieces = [];
  const colors = ['#c8b77f', '#caba84', '#cfc18b', '#c5b47e', '#d1c28d', '#ccbb85'];
  const pairs = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const { x, y, z } = trail.getPoint(t);
    const tangent = trail.getTangent(t);
    const width = (.27 + .09 * Math.cos(t * 3) + between(-.035, .035, rand)) * Math.min(1, (1 - t) * 14 + .15);
    pairs.push([[x - tangent.z * width, y, z + tangent.x * width], [x + tangent.z * width, y, z - tangent.x * width]]);
  }
  for (let i = 0; i < pairs.length - 1; i++) {
    const [a, b] = pairs[i], [c, d] = pairs[i + 1];
    const shade = choose(colors, rand);
    pieces.push([a, b, c, shade], [b, d, c, shade]);
  }
  const path = faceted(pieces, terrainMaterial);
  path.receiveShadow = true;
  return { path, trail };
}

function pathClearance(trail, scale) {
  const route = trail.getPoints(Math.ceil(42 * scale)).map(({ x, z }) => [x * scale, z * scale]);
  return (x, z, margin = 0) => route.every(([px, pz]) => Math.hypot(px - x, pz - z) > .42 * scale + margin);
}

function surroundings(trail, scale = 1) {
  const rand = random(43955);
  const group = new THREE.Group();
  const grass = [];
  const edge = (x, z) => (x / (5.47 * scale)) ** 2 + (z / (3.89 * scale)) ** 2;
  const clear = pathClearance(trail, scale);
  const green = ['#607b43', '#748c48', '#829a50', '#b0b978', '#c3c882'];
  for (let i = 0; i < Math.min(3800, 260 * scale * scale); i++) {
    const x = between(-5.6, 5.6, rand) * scale, z = between(-4.1, 4.1, rand) * scale;
    if (edge(x, z) > .98 || !clear(x, z, .04)) continue;
    for (let blade = 0; blade < 4; blade++) {
      const angle = rand() * TAU;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const w = between(.025, .046, rand), h = between(.09, .23, rand), lean = between(.028, .11, rand);
      const bx = x + between(-.11, .11, rand), bz = z + between(-.11, .11, rand);
      grass.push([[bx - dz * w, .033, bz + dx * w], [bx + dz * w, .033, bz - dx * w], [bx + dx * lean, h, bz + dz * lean], choose(green, rand)]);
    }
  }
  const blades = faceted(grass, terrainMaterial);
  blades.receiveShadow = true;
  group.add(blades);

  const bushColors = ['#4e713f', '#608449', '#6b904a', '#79994e', '#88a253'];
  const rockColors = ['#888d77', '#989d86', '#a9ab96', '#b8b9a0', '#777f6d'];
  const rock = (x, z, size) => {
    const stone = paint(new THREE.DodecahedronGeometry(1, 0), rockColors, rand);
    stone.position.set(x * scale, size * .35, z * scale);
    stone.scale.set(size * between(.85, 1.3, rand), size * between(.57, .84, rand), size * between(.7, 1.1, rand));
    stone.rotation.set(rand() * .5, rand() * TAU, rand() * .6);
    group.add(stone);
  };
  for (const [x, z, s] of [[-3.8, 2.27, .26], [1.2, 3.3, .29], [4.5, 1.13, .24], [-1.05, -3.4, .26], [3.25, -2.65, .19], [-4.36, -.45, .17], [-.7, .68, .12], [.3, -2.5, .15]]) {
    rock(x, z, s);
    rock(x - .27, z + .13, s * .63);
    rock(x + .22, z - .17, s * .42);
  }
  for (const [x, z, s] of [[-4.48, .95, .3], [-2.68, 2.5, .29], [3.69, 1.52, .33], [2.75, -.48, .24], [3.58, -2.18, .33], [2.06, 2.91, .22], [-1.9, -3.31, .24], [-.5, -1.7, .22], [-3.65, -.84, .32], [-1.52, 3.12, .25], [-1.54, .74, .27], [.65, 3.48, .17], [-4.09, -1.73, .23]]) {
    for (let i = 0; i < 3; i++) {
      const bush = paint(new THREE.IcosahedronGeometry(1, 0), bushColors, rand);
      const r = s * between(.62, 1, rand);
      bush.scale.set(r, r * .76, r);
      bush.position.set(x * scale + (i - 1) * s * .7, r * .51, z * scale + between(-s * .5, s * .5, rand));
      bush.rotation.y = rand() * TAU;
      group.add(bush);
    }
  }
  const wildflowers = [];
  for (const [x, z] of [[-2.52, 2.82], [-.8, 2.3], [1.42, 2.97], [.69, 1.13], [-3.76, .83], [2.88, -1.66], [.55, -3.36], [4.43, .82]]) {
    for (let i = 0; i < 9; i++) {
      const bx = x * scale + between(-.33, .33, rand), bz = z * scale + between(-.22, .22, rand);
      if (edge(bx, bz) > .97 || !clear(bx, bz, .04)) continue;
      const h = between(.08, .16, rand), radius = between(.022, .037, rand);
      const color = choose(['#e8dca6', '#f4edc7', '#f1edd7', '#dec478'], rand);
      wildflowers.push([[bx - .009, .03, bz], [bx + .009, .03, bz], [bx, h, bz], '#647e3f']);
      wildflowers.push([[bx - radius, h, bz], [bx, h, bz - radius], [bx + radius, h, bz], color], [[bx + radius, h, bz], [bx, h, bz + radius], [bx - radius, h, bz], color]);
    }
  }
  group.add(faceted(wildflowers, terrainMaterial));
  return group;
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

function treeMesh({ key }, { form, colors: shades }) {
  const rand = random(hash(key));
  const group = new THREE.Group();
  group.rotation.y = rand() * TAU;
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

function positionTrees(trees, scale, clear) {
  const positions = new Map();
  const planted = [];
  const occupied = new Set(trees.map(tree => tree.spot).filter(spot => spot != null));
  const remember = (key, point) => { positions.set(key, point); planted.push(point); };
  const spread = ([x, z]) => [x * scale, z * scale];
  for (const { key, spot } of trees) if (spot != null && slots[spot]) remember(key, spread(slots[spot]));
  for (const { key } of trees) {
    if (positions.has(key)) continue;
    const rand = random(hash(key));
    const growSpots = [[-1.75, -1.34], [.52, 2.98], [4.52, -.73], [-.3, .84], [2.74, -.48], [-3.87, .87], [.1, -2.88], [-2.05, 1.35], [3.19, 2.05]];
    const first = Math.floor(rand() * growSpots.length);
    let best, gap = -1;
    for (let i = 0; i < 110; i++) {
      let point;
      if (i < growSpots.length) point = growSpots[(first + i) % growSpots.length];
      else if (i < growSpots.length + slots.length) {
        const slot = i - growSpots.length;
        if (occupied.has(slot)) continue;
        point = slots[slot];
      } else {
        const angle = rand() * TAU, radius = Math.sqrt(rand()) * .91;
        point = [Math.cos(angle) * 5.5 * radius, Math.sin(angle) * 3.91 * radius];
      }
      point = spread(point);
      if (!clear(...point, .18)) continue;
      const distance = planted.reduce((nearest, other) => Math.min(nearest, Math.hypot(other[0] - point[0], other[1] - point[1])), 3);
      if (distance > gap) { best = point; gap = distance; }
      if (distance > 1.72) break;
    }
    remember(key, best ?? spread(slots[first]));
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
  renderer.toneMappingExposure = 1.09;
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Interactive 3D grove showing the trees you have grown');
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

  scene.add(new THREE.HemisphereLight('#f3faeb', '#8d8d60', 2.25));
  const sun = new THREE.DirectionalLight('#fff3d7', 2.25);
  sun.position.set(-4.6, 9, 4.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 24 });
  sun.shadow.normalBias = .035;
  sun.shadow.bias = -.00035;
  sun.shadow.radius = 3;
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#e5f1ff', .55);
  fill.position.set(5, 3, -4);
  scene.add(fill);

  const terrain = island();
  const { path, trail } = makePath();
  const ground = new THREE.Group();
  ground.add(terrain, path);
  let landScale = 1;
  let decor = surroundings(trail);
  scene.add(ground, decor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 11.8), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(.36, -1.65, .27);
  scene.add(shadow);

  const planted = new Map();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, previous = 0, dirty = true;
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(time) {
    frame = 0;
    const step = Math.min(.045, (time - previous) / 1000);
    previous = time;
    let growing = false;
    for (const [key, tree] of planted) {
      if (Math.abs(tree.scale.x - tree.userData.size) > .001) {
        tree.scale.setScalar(THREE.MathUtils.damp(tree.scale.x, tree.userData.size, 7, step));
        growing = true;
      } else if (tree.userData.size === 0) {
        tree.removeFromParent();
        tree.traverse(child => child.geometry?.dispose());
        planted.delete(key);
      }
    }
    const moved = controls.update();
    if (dirty || moved || growing) renderer.render(scene, camera);
    dirty = false;
    if (moved || growing) request();
  }
  controls.addEventListener('change', () => { dirty = true; request(); });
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

  return {
    update(trees, animate = true, region = DEFAULT_REGION) {
      const species = regionFor(region).trees;
      const nextScale = Math.max(1, Math.sqrt((trees.length + 6) / 18));
      if (nextScale !== landScale) {
        camera.position.sub(controls.target).multiplyScalar(nextScale / landScale).add(controls.target);
        landScale = nextScale;
        ground.scale.set(landScale, 1, landScale);
        shadow.scale.set(landScale, landScale, 1);
        shadow.position.set(.36 * landScale, -1.65, .27 * landScale);
        sun.position.set(-4.6 * landScale, 9 * landScale, 4.8 * landScale);
        const range = 8 * landScale;
        Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range, far: 24 * landScale });
        sun.shadow.camera.updateProjectionMatrix();
        decor.removeFromParent();
        decor.traverse(child => child.geometry?.dispose());
        decor = surroundings(trail, landScale);
        scene.add(decor);
        resize();
      }
      const positions = positionTrees(trees, landScale, pathClearance(trail, landScale));
      for (const tree of planted.values()) tree.userData.size = 0;
      for (const spec of trees) {
        const [x, z] = positions.get(spec.key);
        const size = spec.type === 'goal' ? .49 + .65 * Math.pow(spec.progress, .78) : 1;
        let tree = planted.get(spec.key);
        const profile = species[spec.type];
        if (tree && tree.userData.profile !== profile) {
          tree.removeFromParent();
          tree.traverse(child => child.geometry?.dispose());
          tree = undefined;
        }
        if (!tree) {
          tree = treeMesh(spec, profile);
          tree.userData.profile = profile;
          tree.scale.setScalar(animate && !reducedMotion.matches ? .04 : size);
          scene.add(tree);
          planted.set(spec.key, tree);
        }
        tree.position.set(x, .015, z);
        tree.userData.size = size;
        if (reducedMotion.matches) tree.scale.setScalar(size);
      }
      if (reducedMotion.matches) for (const tree of planted.values()) if (!tree.userData.size) tree.scale.setScalar(0);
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
  };
}
