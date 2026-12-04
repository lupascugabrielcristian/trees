import * as THREE from 'three';

const width = 512, height = 384;
const span = new THREE.Vector2(13, 9.4);
const dx = span.x / width, dz = span.y / height;
const minX = -span.x / 2, minZ = -span.y / 2;
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;

function rasterizeTrail(trail) {
  const nearest = new Float32Array(width * height).fill(Infinity);
  const progress = new Float32Array(nearest.length);
  const steps = 150;
  const points = trail.getSpacedPoints(steps);
  const margin = .62;
  for (let i = 0; i < steps; i++) {
    const a = points[i], b = points[i + 1];
    const vx = b.x - a.x, vz = b.z - a.z, length = vx * vx + vz * vz;
    const left = Math.max(0, Math.floor((Math.min(a.x, b.x) - minX - margin) / dx));
    const right = Math.min(width - 1, Math.ceil((Math.max(a.x, b.x) - minX + margin) / dx));
    const bottom = Math.max(0, Math.floor((Math.min(a.z, b.z) - minZ - margin) / dz));
    const top = Math.min(height - 1, Math.ceil((Math.max(a.z, b.z) - minZ + margin) / dz));
    for (let row = bottom; row <= top; row++) for (let column = left; column <= right; column++) {
      const x = minX + (column + .5) * dx - a.x, z = minZ + (row + .5) * dz - a.z;
      const t = clamp((x * vx + z * vz) / length, 0, 1);
      const distance = Math.hypot(x - vx * t, z - vz * t);
      const index = row * width + column;
      if (distance >= Math.abs(nearest[index])) continue;
      nearest[index] = vx * z - vz * x < 0 ? -distance : distance;
      progress[index] = (i + t) / steps;
    }
  }
  return { nearest, progress };
}

function trailTexture({ trail, phase, wander }, ground) {
  const { nearest, progress } = rasterizeTrail(trail);
  const rgba = new Uint8Array(width * height * 4);
  const palette = ground.path.map(color => new THREE.Color(color));
  const tint = new THREE.Color();
  for (let index = 0; index < nearest.length; index++) {
    const distance = nearest[index];
    if (!Number.isFinite(distance) || Math.abs(distance) > .54) continue;
    const x = minX + (index % width + .5) * dx;
    const z = minZ + (Math.floor(index / width) + .5) * dz;
    const t = progress[index], end = Math.min(t, 1 - t);
    const grain = ((Math.imul(index + 11, 0x45d9f3b) ^ (index >>> 3)) >>> 23) / 511;
    const edgeNoise = wander(x * 5.2 + 19.3, z * 5.2 + 10.1);
    const broad = wander(x * 1.4 + 8.7, z * 1.4 + 13.2);
    const unevenWidth = .285 + Math.sin(t * 11 + phase) * .043 + (wander(t * 5.1 + 9.2, 6.1) - .5) * .105;
    const taper = .51 + .49 * smooth(end, 0, .13);
    const edge = unevenWidth * taper * (.83 + edgeNoise * .35 + broad * .10);
    const wear = Math.abs(distance + (broad - .5) * .073) / edge;
    const cover = 1 - smooth(wear, .57 + .13 * broad, 1.11 + .16 * edgeNoise);
    const alpha = cover * smooth(end, 0, .046) * (.79 + edgeNoise * .13 + grain * .065);
    if (alpha < .008) continue;
    const colorIndex = clamp(broad + (edgeNoise - .5) * .28, 0, 1) * (palette.length - 1);
    const low = Math.floor(colorIndex);
    tint.copy(palette[low]).lerp(palette[Math.min(low + 1, palette.length - 1)], colorIndex - low);
    const grit = grain > .93 ? .065 : grain < .055 ? -.04 : (grain - .5) * .035;
    const edgeShade = smooth(wear, .36, 1.2) * (ground.frozen ? .022 : .072);
    tint.offsetHSL(0, 0, (edgeNoise - .5) * .083 + grit - edgeShade);
    const pixel = index * 4;
    rgba[pixel] = Math.round(tint.r * 255);
    rgba[pixel + 1] = Math.round(tint.g * 255);
    rgba[pixel + 2] = Math.round(tint.b * 255);
    rgba[pixel + 3] = Math.round(alpha * 255);
  }
  const texture = new THREE.DataTexture(rgba, width, height);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function coatTerrain(base, route, ground) {
  const texture = trailTexture(route, ground);
  const material = base.clone();
  material.onBeforeCompile = shader => {
    shader.uniforms.trailSpan = { value: span };
    shader.uniforms.trailTexture = { value: texture };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 trailSpan;\nvarying vec2 trailUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntrailUv = position.xz / trailSpan + 0.5;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D trailTexture;\nvarying vec2 trailUv;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 packedEarth = texture2D(trailTexture, trailUv);
        diffuseColor.rgb = mix(diffuseColor.rgb, packedEarth.rgb, packedEarth.a);`);
  };
  return { material, texture };
}
