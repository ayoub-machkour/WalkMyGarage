import { describe, expect, it } from 'vitest';
import { isGpuPreference, isIntegratedGpu, loadGpuPreference, saveGpuPreference } from './gpu';

describe('gpu choice', () => {
  it('defaults to the dedicated GPU and remembers a choice', () => {
    localStorage.clear();
    expect(loadGpuPreference()).toBe('high-performance');
    saveGpuPreference('low-power');
    expect(loadGpuPreference()).toBe('low-power');
    localStorage.setItem('walkmygarage.gpu', 'nonsense');
    expect(loadGpuPreference()).toBe('high-performance');
    expect(isGpuPreference('default')).toBe(true);
    expect(isGpuPreference('turbo')).toBe(false);
  });

  it('recognises an integrated chip', () => {
    expect(isIntegratedGpu('Intel(R) UHD Graphics 630')).toBe(true);
    expect(isIntegratedGpu('Intel(R) Iris(R) Xe Graphics')).toBe(true);
    expect(isIntegratedGpu('NVIDIA GeForce RTX 3060 Laptop GPU')).toBe(false);
    expect(isIntegratedGpu(null)).toBe(false);
  });
});
