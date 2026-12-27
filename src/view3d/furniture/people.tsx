import { useMemo } from 'react';
import { Quaternion, Vector3 } from 'three';
import type { Item } from '../../model/types';
import { Mat, type MaterialProps, type V3 } from './primitives';

const SKIN = ['#f1c9a5', '#d9a47a', '#b57a50', '#8a5a3a', '#6b4429'];
const HAIR = ['#1b1512', '#3a261a', '#6a4a2c', '#b88a4a', '#8a8a8a'];
const SHIRT = ['#3f6fa6', '#a8483f', '#d9b25a', '#4f8a6a', '#7b5aa6', '#e8e2d6', '#d97a4a'];
const TROUSERS = ['#2f3a4f', '#3a3a3e', '#5a4a3a', '#46506a'];

/** Stable pick from a list, from the item id, so a person looks the same every time. */
function pick<T>(list: readonly T[], seed: number, salt: number): T {
  return list[Math.abs(Math.imul(seed ^ (salt * 2654435761), 2246822519) >>> 3) % list.length]!;
}
const hashOf = (id: string) => [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

const matte = (color: string, roughness = 0.85): MaterialProps => ({ color, roughness });

/** A rounded limb between two points. */
function Limb({ a, b, r, m, hl }: { a: V3; b: V3; r: number; m: MaterialProps; hl: boolean }) {
  const { position, quaternion, length } = useMemo(() => {
    const from = new Vector3(...a);
    const to = new Vector3(...b);
    const dir = to.clone().sub(from);
    const length = Math.max(0.001, dir.length());
    return {
      position: from.clone().add(to).multiplyScalar(0.5).toArray() as V3,
      quaternion: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize()),
      length,
    };
  }, [a, b]);
  return (
    <mesh position={position} quaternion={quaternion} castShadow>
      <capsuleGeometry args={[r, Math.max(0.001, length - r * 2), 4, 10]} />
      <Mat m={m} highlight={hl} />
    </mesh>
  );
}

function Ball({ p, r, m, hl, s = [1, 1, 1] }: { p: V3; r: number; m: MaterialProps; hl: boolean; s?: V3 }) {
  return (
    <mesh position={p} scale={s} castShadow>
      <sphereGeometry args={[r, 16, 12]} />
      <Mat m={m} highlight={hl} />
    </mesh>
  );
}

function Slab({ p, s, m, hl, r }: { p: V3; s: V3; m: MaterialProps; hl: boolean; r?: V3 }) {
  return (
    <mesh position={p} rotation={r} castShadow>
      <boxGeometry args={s} />
      <Mat m={m} highlight={hl} />
    </mesh>
  );
}

/** Elbow for a two-bone arm: halfway, dropped and pushed outward a little. */
function elbow(shoulder: V3, hand: V3, side: number): V3 {
  return [
    (shoulder[0] + hand[0]) / 2 + side * 0.05,
    (shoulder[1] + hand[1]) / 2 - 0.07,
    (shoulder[2] + hand[2]) / 2 - 0.03,
  ];
}

/** Knee for a two-bone leg: halfway, pushed forward. */
function knee(hip: V3, foot: V3): V3 {
  return [(hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2 + 0.03, (hip[2] + foot[2]) / 2 + 0.07];
}

export type PersonKind = 'seated' | 'waiter' | 'barista' | 'dishwasher';

interface Pose {
  hip: number;
  hipZ: number;
  shoulder: number;
  lean: number;
  head: number;
  legs: 'stand' | 'sit';
  hands: [V3, V3];
}

const POSES: Record<PersonKind, Pose> = {
  seated: { hip: 0.5, hipZ: -0.05, shoulder: 1.0, lean: 0.03, head: 1.2, legs: 'sit', hands: [[-0.2, 0.78, 0.4], [0.2, 0.78, 0.4]] },
  waiter: { hip: 0.95, hipZ: 0, shoulder: 1.45, lean: 0, head: 1.66, legs: 'stand', hands: [[-0.17, 0.95, -0.14], [0.27, 1.25, 0.32]] },
  barista: { hip: 0.95, hipZ: 0, shoulder: 1.44, lean: 0.04, head: 1.65, legs: 'stand', hands: [[-0.2, 1.08, 0.4], [0.2, 1.08, 0.4]] },
  dishwasher: { hip: 0.95, hipZ: 0, shoulder: 1.42, lean: 0.14, head: 1.6, legs: 'stand', hands: [[-0.17, 1.02, 0.42], [0.17, 1.0, 0.44]] },
};

/**
 * A stylised person in the object's local frame (front is +z, feet on the floor at the
 * origin). Skin, hair and clothes come from the item id; the kind sets pose and outfit.
 */
export function PersonModel({ item, kind, hl }: { item: Item; kind: PersonKind; hl: boolean }) {
  const seed = hashOf(item.id);
  const pose = POSES[kind];
  const skin = matte(pick(SKIN, seed, 1), 0.6);
  const hair = matte(pick(HAIR, seed, 2), 0.9);
  const staff = kind !== 'seated';
  const shirtColor = kind === 'waiter' ? '#f4f1ea' : kind === 'barista' ? '#e8e2d6' : kind === 'dishwasher' ? '#4f6f8f' : pick(SHIRT, seed, 3);
  const shirt = matte(shirtColor);
  const trousers = matte(kind === 'waiter' ? '#1f2024' : pick(TROUSERS, seed, 4));
  const shoes = matte('#2a2522', 0.6);
  const apron = matte(kind === 'barista' ? '#5a3b28' : '#e9e4d8');
  const glove = matte('#e6c53a', 0.5);

  const { hip, hipZ, shoulder, lean, head } = pose;
  const sh = (x: number): V3 => [x, shoulder, hipZ + lean];
  const legSpread = 0.09;
  const legs = [-1, 1].map((side) => {
    const hipP: V3 = [side * legSpread, hip - 0.04, hipZ];
    if (pose.legs === 'sit') {
      const kneeP: V3 = [side * 0.1, 0.5, 0.38];
      const ankle: V3 = [side * 0.1, 0.09, 0.4];
      return { side, hipP, kneeP, ankle, foot: [side * 0.1, 0.04, 0.48] as V3 };
    }
    const ankle: V3 = [side * 0.1, 0.08, 0.0];
    return { side, hipP, kneeP: knee(hipP, ankle), ankle, foot: [side * 0.1, 0.04, 0.07] as V3 };
  });
  const torsoMid: V3 = [0, (hip + shoulder) / 2, hipZ + lean / 2];

  return (
    <group>
      {legs.map((l) => (
        <group key={l.side}>
          <Limb a={l.hipP} b={l.kneeP} r={0.075} m={trousers} hl={hl} />
          <Limb a={l.kneeP} b={l.ankle} r={0.06} m={trousers} hl={hl} />
          <Slab p={l.foot} s={[0.1, 0.07, 0.26]} m={shoes} hl={hl} />
        </group>
      ))}
      <Slab p={[0, hip, hipZ]} s={[0.34, 0.16, 0.2]} m={trousers} hl={hl} />
      <Slab p={torsoMid} s={[0.38, shoulder - hip, 0.2]} m={shirt} hl={hl} r={[lean * 1.4, 0, 0]} />
      {kind === 'barista' && <Slab p={[0, hip + 0.28, hipZ + 0.11]} s={[0.3, 0.52, 0.02]} m={apron} hl={hl} />}
      {kind === 'dishwasher' && <Slab p={[0, hip + 0.22, hipZ + lean + 0.1]} s={[0.34, 0.6, 0.02]} m={apron} hl={hl} />}
      {kind === 'waiter' && <Slab p={[0, hip + 0.3, hipZ + 0.105]} s={[0.34, 0.36, 0.02]} m={matte('#1f2024')} hl={hl} />}
      {kind === 'waiter' && <Slab p={[0, shoulder - 0.03, hipZ + 0.11]} s={[0.07, 0.035, 0.02]} m={matte('#1f2024')} hl={hl} />}
      <Limb a={[0, shoulder + 0.02, hipZ + lean]} b={[0, shoulder + 0.1, hipZ + lean * 1.1]} r={0.05} m={skin} hl={hl} />
      <Ball p={[0, head, hipZ + lean * 1.2]} r={0.105} m={skin} hl={hl} s={[0.92, 1.08, 1]} />
      <Ball p={[0, head + 0.03, hipZ + lean * 1.2 - 0.025]} r={0.11} m={hair} hl={hl} s={[0.96, 0.95, 1]} />
      {pose.hands.map((hand, i) => {
        const side = i === 0 ? -1 : 1;
        const s = sh(side * 0.2);
        const handP: V3 = [hand[0], hand[1], hand[2] + 0 * hipZ];
        const e = elbow(s, handP, side);
        const sleeve = kind === 'seated' || staff ? shirt : skin;
        const skinOrGlove = kind === 'dishwasher' ? glove : skin;
        return (
          <group key={side}>
            <Ball p={s} r={0.065} m={shirt} hl={hl} />
            <Limb a={s} b={e} r={0.052} m={sleeve} hl={hl} />
            <Limb a={e} b={handP} r={0.045} m={kind === 'dishwasher' ? glove : skin} hl={hl} />
            <Ball p={handP} r={0.05} m={skinOrGlove} hl={hl} />
          </group>
        );
      })}
      {kind === 'seated' && <Cup p={[0.22, 0.8, 0.4]} hl={hl} />}
      {kind === 'waiter' && <Tray p={[0.27, 1.29, 0.32]} hl={hl} />}
    </group>
  );
}

function Cup({ p, hl }: { p: V3; hl: boolean }) {
  return (
    <mesh position={p} castShadow>
      <cylinderGeometry args={[0.04, 0.03, 0.07, 14]} />
      <Mat m={{ color: '#fbfaf7', roughness: 0.2 }} highlight={hl} />
    </mesh>
  );
}

function Tray({ p, hl }: { p: V3; hl: boolean }) {
  return (
    <group position={p}>
      <mesh castShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.02, 28]} />
        <Mat m={{ color: '#c9ccd0', roughness: 0.25, metalness: 0.85 }} highlight={hl} />
      </mesh>
      {([[-0.07, 0.03], [0.07, -0.03], [0, 0.09]] as const).map(([x, z], i) => (
        <mesh key={i} position={[x, 0.05, z]} castShadow>
          <cylinderGeometry args={[0.04, 0.03, 0.07, 14]} />
          <Mat m={{ color: '#fbfaf7', roughness: 0.2 }} highlight={hl} />
        </mesh>
      ))}
    </group>
  );
}
