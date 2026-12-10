import type { ZoneShape } from '@openv/contracts';
import { describe, expect, it } from 'vitest';
import { pointInPolygon, shapeBounds, shapeContains, ZoneIndex } from './geometry.ts';

const at = (x: number, y: number, z = 0) => ({ x, y, z });

describe('geometry', () => {
  it('rotated boxes run their length along the heading', () => {
    const box: ZoneShape = { type: 'box', center: at(0, 0), length: 10, width: 2, heading: 0 };
    expect(shapeContains(box, at(0, 4.9))).toBe(true);
    expect(shapeContains(box, at(4.9, 0))).toBe(false);
    const turned: ZoneShape = { ...box, heading: 90 };
    expect(shapeContains(turned, at(-4.9, 0))).toBe(true);
    expect(shapeContains(turned, at(0, 4.9))).toBe(false);
    const b = shapeBounds(turned);
    expect(b.maxX).toBeCloseTo(5);
    expect(b.maxY).toBeCloseTo(1);
  });

  it('honours height limits', () => {
    const box: ZoneShape = {
      type: 'box',
      center: at(0, 0),
      length: 4,
      width: 4,
      heading: 0,
      minZ: 0,
      maxZ: 5,
    };
    expect(shapeContains(box, at(0, 0, 6))).toBe(false);
    const cyl: ZoneShape = { type: 'cylinder', center: { x: 0, y: 0 }, radius: 3, minZ: -1, maxZ: 1 };
    expect(shapeContains(cyl, at(2, 2, 0))).toBe(true);
    expect(shapeContains(cyl, at(2, 2, 2))).toBe(false);
    expect(shapeContains({ type: 'sphere', center: at(0, 0, 0), radius: 3 }, at(2, 2, 2))).toBe(false);
  });

  it('tests concave polygons and combos', () => {
    const l = [at(0, 0), at(10, 0), at(10, 2), at(2, 2), at(2, 10), at(0, 10)];
    expect(pointInPolygon(at(1, 9), l)).toBe(true);
    expect(pointInPolygon(at(5, 5), l)).toBe(false);
    const combo: ZoneShape = {
      type: 'combo',
      parts: [
        { type: 'sphere', center: at(0, 0), radius: 1 },
        { type: 'poly', points: l.map((p) => ({ x: p.x + 100, y: p.y })) },
      ],
    };
    expect(shapeContains(combo, at(101, 9))).toBe(true);
    expect(shapeContains(combo, at(50, 0))).toBe(false);
  });

  it('indexes zones by grid cell', () => {
    const index = new ZoneIndex<{ shape: ZoneShape; bucket: number }>(128);
    index.set('a', { shape: { type: 'sphere', center: at(10, 10), radius: 5 }, bucket: 0 });
    index.set('b', { shape: { type: 'sphere', center: at(130, 10), radius: 5 }, bucket: 1 });
    expect(index.at(at(10, 12)).map(([id]) => id)).toEqual(['a']);
    expect(index.at(at(130, 10), (z) => z.bucket === 0)).toEqual([]);
    expect(index.near(at(300, 10))).toBe(true);
    expect(index.near(at(1000, 1000))).toBe(false);
    index.delete('a');
    expect(index.at(at(10, 12))).toEqual([]);
    expect(index.size).toBe(1);
  });
});
