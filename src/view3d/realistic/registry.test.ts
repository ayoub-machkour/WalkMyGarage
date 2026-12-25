import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalogEntry } from '../../catalog/catalog';
import { REALISTIC_TYPES, realisticModel } from './registry';

describe('realistic model registry', () => {
  it('maps only catalog types, to model files shipped with the app', () => {
    for (const type of REALISTIC_TYPES) {
      expect(catalogEntry(type), type).toBeDefined();
      const ref = realisticModel(type)!;
      expect(ref.url).toMatch(/^\/models\/[a-z-]+\.glb$/);
      expect(existsSync(resolve(__dirname, '../../../public', ref.url.slice(1))), ref.url).toBe(true);
    }
  });

  it('credits every model file, as the CC Attribution licence requires', () => {
    const models = resolve(__dirname, '../../../public/models');
    const credits = ['CREDITS.md', 'CREDITS-SKETCHFAB.md'].map((f) => readFileSync(resolve(models, f), 'utf8')).join('\n');
    const files = new Set(REALISTIC_TYPES.map((type) => realisticModel(type)!.url.split('/').pop()));
    for (const file of files) expect(credits, file).toContain(`| ${file} |`);
  });

  it('keeps procedural models for everything else', () => {
    expect(realisticModel('cafe-counter')).toBeNull();
    expect(realisticModel('../../etc/passwd')).toBeNull();
    expect(realisticModel('constructor')).toBeNull();
    expect(realisticModel('__proto__')).toBeNull();
  });
});
