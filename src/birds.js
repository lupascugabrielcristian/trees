import * as THREE from 'three';

const feathers = new THREE.MeshStandardMaterial({ color: '#263e47', side: THREE.DoubleSide, roughness: 1 });
const wingTips = new THREE.MeshStandardMaterial({ color: '#172e3c', side: THREE.DoubleSide, roughness: 1 });
const breast = new THREE.MeshStandardMaterial({ color: '#ddc8a9', flatShading: true });
const head = new THREE.MeshStandardMaterial({ color: '#41606d', flatShading: true });
const plumage = new THREE.IcosahedronGeometry(1, 0);

function featherSurface(points, faces, material) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(faces.flatMap(face => face.flatMap(i => points[i])), 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}

function wing() {
  const root = new THREE.Group();
  const outer = new THREE.Group();
  outer.position.set(.19, .035, .006);
  root.add(featherSurface(
    [[0, 0, .076], [0, -.012, -.10], [.19, .035, .006], [.18, .001, -.118], [.10, .032, -.036]],
    [[0, 1, 4], [0, 4, 2], [4, 1, 3], [4, 3, 2]],
    feathers,
  ), outer);
  outer.add(featherSurface(
    [[0, 0, 0], [-.01, -.034, -.124], [.135, -.013, -.104], [.255, -.057, -.149], [.093, -.01, -.057]],
    [[0, 1, 4], [4, 1, 2], [0, 4, 3], [4, 2, 3]],
    wingTips,
  ));
  return { root, outer };
}

function bird() {
  const body = new THREE.Group();
  body.rotation.order = 'YXZ';
  const torso = new THREE.Mesh(plumage, breast);
  torso.scale.set(.071, .066, .161);
  const crown = new THREE.Mesh(plumage, head);
  crown.scale.set(.061, .055, .074);
  crown.position.set(0, .025, .112);
  body.add(torso, crown, featherSurface(
    [[-.045, .012, -.11], [.045, .012, -.11], [0, 0, -.235], [-.081, .006, -.288], [.081, .006, -.288]],
    [[0, 1, 2], [0, 2, 3], [1, 4, 2]],
    feathers,
  ));
  const left = wing(), right = wing();
  left.root.scale.x = -1;
  left.root.position.x = -.039;
  right.root.position.x = .039;
  body.add(left.root, right.root);
  return { body, left, right };
}

export function createFlock() {
  const mesh = new THREE.Group();
  const flock = [
    { angle: 0, radius: .97, height: 3.46, size: 1.02 },
    { angle: -.22, radius: .91, height: 3.12, size: .83 },
    { angle: -.44, radius: 1.08, height: 3.40, size: .95 },
    { angle: -.7, radius: .97, height: 3.65, size: .78 },
    { angle: -.93, radius: 1.02, height: 3.28, size: .88 },
  ].map(spec => {
    const model = bird();
    model.body.scale.setScalar(spec.size);
    mesh.add(model.body);
    return { ...spec, ...model };
  });
  return {
    mesh,
    update(time, scale, wind, still) {
      for (const { body, left, right, angle, radius, height } of flock) {
        const orbit = time * .24 - 1.02 + angle;
        const drift = Math.sin(time * .82 + angle * 3);
        const lift = Math.sin(orbit * 2.4 + angle);
        const flutter = Math.sin(orbit * 3.2 + angle * 4);
        const x = Math.cos(orbit) * 5.35 * radius * scale;
        const z = Math.sin(orbit) * 3.85 * radius * scale;
        body.position.set(x + wind * drift * .2, height + lift * .21 + wind * drift * .14, z + wind * drift * .14);
        body.rotation.set(-lift * .085, Math.atan2(-Math.sin(orbit) * 5.35, Math.cos(orbit) * 3.85), -.16 + flutter * .065 + wind * drift * .1);
        const beat = still ? 0 : Math.sin(time * (17 + radius * 2) + angle * 12) * THREE.MathUtils.smoothstep(flutter, -.6, .25);
        right.root.rotation.z = .12 + beat * .55;
        left.root.rotation.z = -.12 - beat * .55;
        left.outer.rotation.z = right.outer.rotation.z = -.15 + beat * .34;
      }
    },
  };
}
