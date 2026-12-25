/**
 * Planar UVs in metres from world positions (box mapping): horizontal faces use
 * (x, z), faces facing ±x use (z, y), faces facing ±z use (x, y). Textures then
 * tile at real-world sizes on any generated mesh, with no seams between pieces.
 */
export function worldUvs(positions: ArrayLike<number>): Float32Array {
  const uvs = new Float32Array((positions.length / 3) * 2);
  for (let t = 0; t < positions.length; t += 9) {
    const ax = positions[t]!, ay = positions[t + 1]!, az = positions[t + 2]!;
    const ux = positions[t + 3]! - ax, uy = positions[t + 4]! - ay, uz = positions[t + 5]! - az;
    const vx = positions[t + 6]! - ax, vy = positions[t + 7]! - ay, vz = positions[t + 8]! - az;
    const nx = Math.abs(uy * vz - uz * vy);
    const ny = Math.abs(uz * vx - ux * vz);
    const nz = Math.abs(ux * vy - uy * vx);
    for (let k = 0; k < 3; k++) {
      const i = t + k * 3;
      const o = ((t / 3 + k) * 2) | 0;
      const x = positions[i]!, y = positions[i + 1]!, z = positions[i + 2]!;
      if (ny >= nx && ny >= nz) {
        uvs[o] = x;
        uvs[o + 1] = z;
      } else if (nx >= nz) {
        uvs[o] = z;
        uvs[o + 1] = y;
      } else {
        uvs[o] = x;
        uvs[o + 1] = y;
      }
    }
  }
  return uvs;
}
