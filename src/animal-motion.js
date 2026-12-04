import * as THREE from 'three';

const gaits = {
  crane: { speed: .38, stride: .42, stance: .64, lift: .095, bodyRise: .014 },
  skunk: { speed: .30, stride: .29, stance: .69, lift: .039, bodyRise: .012 },
  elephant: { speed: .28, stride: .33, stance: .74, lift: .045, bodyRise: .010 },
  'polar-bear': { speed: .31, stride: .42, stance: .72, lift: .060, bodyRise: .014 },
  rabbit: { speed: .32, stride: .36, stance: .42, lift: .085, bodyRise: .065, bound: true },
  frog: { speed: .27, stride: .38, stance: .45, lift: .14, bodyRise: .11, bound: true },
  kangaroo: { speed: .38, stride: .49, stance: .40, lift: .16, bodyRise: .13, bound: true },
};

const TAU = Math.PI * 2;
const up = new THREE.Vector3(0, 1, 0);

export function legPose(upper, lower, foot, hip, rest, bend) {
  const ankle = new THREE.Vector3(), socket = new THREE.Vector3(), axis = new THREE.Vector3();
  const knee = new THREE.Vector3(), hinge = new THREE.Vector3(), bone = new THREE.Vector3();
  const ankleHeight = foot.scale.y;
  const reach = hip.distanceTo(ankle.set(rest.x, ankleHeight, rest.y));
  const upperLength = reach * .57, lowerLength = reach * .55;
  function aim(mesh, a, b) {
    bone.subVectors(b, a);
    mesh.position.copy(a).lerp(b, .5);
    mesh.scale.y = bone.length();
    mesh.quaternion.setFromUnitVectors(up, bone.normalize());
  }
  return (x, y, z, yaw, body) => {
    ankle.set(x, y + ankleHeight, z);
    socket.copy(hip).applyQuaternion(body.quaternion).add(body.position);
    axis.subVectors(ankle, socket);
    const distance = Math.max(.001, axis.length());
    axis.divideScalar(distance);
    const along = Math.min(upperLength, (upperLength ** 2 - lowerLength ** 2 + distance ** 2) / (2 * distance));
    const fold = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
    hinge.set(0, 0, bend).addScaledVector(axis, -axis.z * bend).normalize();
    knee.copy(socket).addScaledVector(axis, along).addScaledVector(hinge, fold);
    aim(upper, socket, knee);
    aim(lower, knee, ankle);
    foot.rotation.y = yaw;
    const toe = foot.scale.z * .30;
    foot.position.set(x + Math.sin(yaw) * toe, y + ankleHeight, z + Math.cos(yaw) * toe);
  };
}

const turnRadius = .16;

function offsetPoint({ point, tangent }, sideways, forward = 0) {
  return new THREE.Vector3(
    point.x + tangent.z * sideways + tangent.x * forward,
    0,
    point.z - tangent.x * sideways + tangent.z * forward,
  );
}

// For each stretch of the trail, find the least costly sequence of safe lateral offsets.
// Adjacent offsets and a cost for changing them keep the route from zigzagging between trees.
function meadowPass(frames, side, reach, canWalk) {
  const lanes = 8, last = frames.length - 1;
  const grid = frames.map((frame, i) => Array.from({ length: i === 0 || i === last ? 1 : lanes }, (_, j) => ({
    point: offsetPoint(frame, side * (turnRadius + reach * j / (lanes - 1))),
    cost: Infinity,
    previous: null,
  })));
  grid[0][0].cost = 0;
  for (let i = 1; i <= last; i++) {
    const preference = (lanes - 1) * Math.sin(Math.PI * i / last) ** .58;
    for (const [j, node] of grid[i].entries()) {
      if (!canWalk(node.point.x, node.point.z)) continue;
      for (let k = Math.max(0, j - 1); k <= Math.min(j + 1, grid[i - 1].length - 1); k++) {
        const from = grid[i - 1][k];
        const cost = from.cost + ((j - preference) / lanes) ** 2 + Math.abs(j - k) * .17;
        if (cost >= node.cost) continue;
        const a = from.point, b = node.point;
        if (![.25, .5, .75].every(t => canWalk(THREE.MathUtils.lerp(a.x, b.x, t), THREE.MathUtils.lerp(a.z, b.z, t)))) continue;
        node.cost = cost;
        node.previous = from;
      }
    }
  }
  const points = [];
  let node = grid[last][0];
  if (!Number.isFinite(node.cost)) return null;
  while (node) {
    points.push(node.point);
    node = node.previous;
  }
  return points.reverse();
}

function makeRoute(passes, frames) {
  const points = passes.flatMap(([side, pass]) => {
    const frame = frames[side > 0 ? frames.length - 1 : 0];
    const turn = Array.from({ length: 10 }, (_, i) => {
      const angle = Math.PI * (i + 1) / 11;
      return offsetPoint(frame, side * turnRadius * Math.cos(angle), side * turnRadius * Math.sin(angle));
    });
    return [...pass, ...turn];
  });
  return new THREE.CatmullRomCurve3(points, true, 'centripetal');
}

// Keep one pass on the trail and send the return through clearings where there is room.
export function walkingRoute(trail, scale, canWalk, nearStart = true) {
  const samples = 68;
  const frames = Array.from({ length: samples + 1 }, (_, i) => {
    const t = THREE.MathUtils.lerp(.075, .925, i / samples);
    return { point: trail.getPointAt(t).multiplyScalar(scale), tangent: trail.getTangentAt(t) };
  });
  const reverse = frames.slice().reverse();
  const track = frames.map(frame => offsetPoint(frame, turnRadius));
  const homeward = reverse.map(frame => offsetPoint(frame, -turnRadius));
  const startingSide = nearStart ? 1 : -1;
  for (const reach of [2.4, 1.6, 1.0, .65]) {
    for (const side of [startingSide, -startingSide]) {
      const detour = meadowPass(side < 0 ? reverse : frames, side, reach, canWalk);
      if (!detour) continue;
      const curve = makeRoute([[1, side > 0 ? detour : track], [-1, side < 0 ? detour : homeward]], frames);
      if (curve.getPoints(curve.points.length * 5).every(({ x, z }) => canWalk(x, z))) {
        const from = Math.round(samples * (side === startingSide ? .18 : .82));
        return { curve, entry: detour[from] };
      }
    }
  }
  return {
    curve: makeRoute([[1, track], [-1, homeward]], frames),
    entry: nearStart ? track[4] : homeward[4],
  };
}

export function createAnimalWalk(trail, scale, heightAt, canWalk, nearStart, startAt) {
  const { curve: route, entry } = walkingRoute(trail, scale, canWalk, nearStart);
  route.arcLengthDivisions = 820;
  const routeLength = route.getLength();
  const anchor = startAt ?? entry;
  const startSamples = route.getSpacedPoints(220);
  let best = Infinity, start = 0;
  for (const [i, point] of startSamples.entries()) {
    const gap = (point.x - anchor.x) ** 2 + (point.z - anchor.z) ** 2;
    if (gap < best) { start = i; best = gap; }
  }
  let distance = start / (startSamples.length - 1) * routeLength, walked = 0;
  const wrap = value => THREE.MathUtils.euclideanModulo(value, 1);
  const place = new THREE.Vector3(), footPoint = new THREE.Vector3();
  return (animal, seconds, still) => {
    const { mesh, model, body, legs, form, neck } = animal;
    const gait = gaits[form];
    const movement = still ? 0 : gait.speed * seconds;
    distance = THREE.MathUtils.euclideanModulo(distance + movement, routeLength);
    walked += movement;
    const progress = distance / routeLength;
    const cycle = walked / gait.stride;
    const phase = wrap(cycle);
    const beat = phase * TAU;
    const tangent = route.getTangentAt(progress);
    route.getPointAt(progress, place);
    const yaw = Math.atan2(tangent.x, tangent.z);
    const sin = tangent.x, cos = tangent.z;
    mesh.position.set(place.x, heightAt(place.x, place.z), place.z);
    mesh.rotation.y = yaw;

    const jump = Math.max(0, (phase - gait.stance) / (1 - gait.stance));
    const rise = gait.bound ? Math.sin(jump * Math.PI) : -.5 * Math.cos(beat * 2);
    body.position.y = still ? 0 : gait.bodyRise * rise / model.scale.x;
    body.rotation.x = still ? 0 : (gait.bound ? -.16 : -.035) * Math.sin(beat * (gait.bound ? 1 : 2));
    body.rotation.z = still || gait.bound ? 0 : Math.sin(beat) * .045;
    if (neck) {
      const crane = form === 'crane';
      neck.rotation.x = still ? 0 : (crane ? .065 : .032) * Math.sin(beat * 2 - .7) - body.rotation.x;
      neck.rotation.z = still ? 0 : -body.rotation.z * .65;
    }

    for (const { pose, rest, offset } of legs) {
      const stride = wrap(phase + offset);
      const swing = Math.max(0, (stride - gait.stance) / (1 - gait.stance));
      const swingProgress = THREE.MathUtils.smoothstep(swing, 0, 1);
      // In stance, absolute contact distance is constant as the body advances.
      const contact = distance + (still ? 0 : gait.stride * (gait.stance / 2 - stride + swingProgress));
      const u = wrap(contact / routeLength);
      const footTangent = route.getTangentAt(u);
      route.getPointAt(u, footPoint);
      const size = model.scale.x;
      const x = footPoint.x + size * (footTangent.z * rest.x + footTangent.x * rest.y);
      const z = footPoint.z + size * (footTangent.z * rest.y - footTangent.x * rest.x);
      const dx = x - place.x, dz = z - place.z;
      const lift = still ? 0 : Math.sin(swing * Math.PI) ** 1.4 * gait.lift;
      const y = heightAt(x, z) + lift - mesh.position.y - model.position.y;
      pose((dx * cos - dz * sin) / size, y / size, (dx * sin + dz * cos) / size, Math.atan2(footTangent.x, footTangent.z) - yaw, body);
    }
  };
}
