import { baseRect } from '../model/base';
import type { Plan } from '../model/types';

/** The slab the building stands on: top at floor level, going down by its thickness. */
export function Base3D({ plan }: { plan: Plan }) {
  const rect = baseRect(plan);
  const base = plan.settings.base;
  if (!rect || !base) return null;
  const w = rect.x1 - rect.x0;
  const d = rect.y1 - rect.y0;
  return (
    <mesh position={[(rect.x0 + rect.x1) / 2, -base.thickness / 2 - 0.002, (rect.y0 + rect.y1) / 2]} receiveShadow castShadow>
      <boxGeometry args={[w, base.thickness, d]} />
      <meshStandardMaterial color={base.color} roughness={0.95} />
    </mesh>
  );
}
