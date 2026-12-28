import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FLOOR_FINISHES } from '../../model/finishes';
import { MATERIALS } from '../../model/materials';
import { PHOTOS } from './photo';

describe('photographic materials', () => {
  const ids = Object.keys(PHOTOS);

  it('ship all three maps for every material', () => {
    for (const id of ids) {
      for (const file of ['color', 'normal', 'roughness']) {
        expect(existsSync(`public/textures/${id}/${file}.jpg`), `${id}/${file}`).toBe(true);
      }
    }
  });

  it('are offered as materials, and the floor ones as floor finishes', () => {
    for (const id of ids) expect(MATERIALS.some((m) => m.id === id)).toBe(true);
    for (const id of ['slate', 'terrazzo-rose', 'terrazzo-dark', 'tiles-white', 'ash-floor']) expect(FLOOR_FINISHES.some((f) => f.id === id)).toBe(true);
  });
});
