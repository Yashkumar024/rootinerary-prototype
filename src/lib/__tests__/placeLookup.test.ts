import { describe, expect, it } from 'vitest';
import { classifyClimate, describeNormals, seasonsFromNormals, type ClimateNormals } from '../placeLookup';

// Rounded monthly averages, January to December
const normals = (temp: number[], rain: number[]): ClimateNormals => ({
  temp,
  rain,
  humidity: temp.map(() => 60),
  years: [2021, 2025],
});

const PLACES: Record<string, [ClimateNormals, string]> = {
  Berlin: [normals([1, 2, 5, 10, 14, 18, 20, 19, 15, 10, 5, 2], [42, 33, 40, 37, 54, 69, 56, 58, 45, 37, 44, 55]), 'cold-winter'],
  London: [normals([6, 6, 8, 10, 13, 16, 18, 18, 16, 12, 9, 7], [55, 41, 41, 43, 47, 45, 45, 50, 49, 69, 59, 55]), 'temperate'],
  Lisbon: [normals([12, 13, 15, 16, 19, 22, 24, 24, 22, 19, 15, 13], [100, 90, 60, 65, 50, 15, 4, 6, 30, 95, 125, 120]), 'mediterranean'],
  Hyderabad: [normals([22, 25, 28, 31, 33, 29, 27, 26, 26, 25, 23, 21], [6, 8, 15, 20, 30, 110, 160, 170, 160, 90, 25, 5]), 'hot-monsoon'],
  Mumbai: [normals([24, 25, 27, 29, 30, 29, 28, 27, 28, 29, 28, 26], [1, 1, 0, 1, 15, 500, 840, 550, 330, 80, 15, 5]), 'tropical-wet'],
  Riyadh: [normals([14, 17, 21, 27, 32, 35, 36, 36, 33, 27, 20, 15], [12, 8, 22, 25, 5, 0, 0, 0, 0, 1, 6, 12]), 'hot-dry'],
};

describe('classifyClimate', () => {
  for (const [place, [n, expected]] of Object.entries(PLACES)) {
    it(`puts ${place} in ${expected}`, () => expect(classifyClimate(n)).toBe(expected));
  }
});

describe('seasonsFromNormals', () => {
  it('finds the monsoon months from the rain records', () => {
    const [n] = PLACES.Mumbai;
    const monsoon = seasonsFromNormals('tropical-wet', n, 19).find((s) => s.key === 'monsoon');
    expect(monsoon?.months).toEqual(expect.arrayContaining([6, 7, 8, 9]));
  });

  it('flips the seasons in the southern hemisphere', () => {
    const [n] = PLACES.London;
    const north = seasonsFromNormals('temperate', n, 51).find((s) => s.key === 'winter')!;
    const south = seasonsFromNormals('temperate', n, -37).find((s) => s.key === 'winter')!;
    expect(north.months).toContain(1);
    expect(south.months).toContain(7);
  });

  it('covers every month exactly once', () => {
    const [n] = PLACES.Hyderabad;
    const months = seasonsFromNormals('hot-monsoon', n, 17).flatMap((s) => s.months).sort((a, b) => a - b);
    expect(months).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
});

describe('describeNormals', () => {
  it('writes ranges with "to", not dashes', () => {
    const text = describeNormals(PLACES.Berlin[0]);
    expect(text).toMatch(/1 to 20 °C/);
    expect(text).not.toMatch(/[–—]/);
  });
});

describe('polar places', () => {
  it('classifies places with no warm month as polar', () => {
    const mcmurdo = normals([-7, -14, -22, -27, -27, -26, -30, -31, -27, -22, -14, -6], [20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20]);
    expect(classifyClimate(mcmurdo)).toBe('polar');
  });
});
