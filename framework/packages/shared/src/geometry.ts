import type { SimpleZoneShape, Vec2, Vec3, ZoneShape } from '@openv/contracts';

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const withinZ = (z: number, minZ: number | undefined, maxZ: number | undefined) =>
  (minZ === undefined || z >= minZ) && (maxZ === undefined || z <= maxZ);

/**
 * A box's length runs along its heading. GTA headings are degrees counter-clockwise from north (+Y), so the
 * forward axis is (−sin h, cos h) and the right axis is (cos h, sin h).
 */
function inBox(shape: Extract<SimpleZoneShape, { type: 'box' }>, p: Vec3): boolean {
  const h = (shape.heading * Math.PI) / 180;
  const dx = p.x - shape.center.x;
  const dy = p.y - shape.center.y;
  const forward = -dx * Math.sin(h) + dy * Math.cos(h);
  const right = dx * Math.cos(h) + dy * Math.sin(h);
  return (
    Math.abs(forward) <= shape.length / 2 &&
    Math.abs(right) <= shape.width / 2 &&
    withinZ(p.z, shape.minZ, shape.maxZ)
  );
}

/** Even-odd ray cast to +X. */
export function pointInPolygon(p: Vec2, points: readonly Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i]!;
    const b = points[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function inSimple(shape: SimpleZoneShape, p: Vec3): boolean {
  switch (shape.type) {
    case 'box':
      return inBox(shape, p);
    case 'sphere':
      return Math.hypot(p.x - shape.center.x, p.y - shape.center.y, p.z - shape.center.z) <= shape.radius;
    case 'cylinder':
      return (
        Math.hypot(p.x - shape.center.x, p.y - shape.center.y) <= shape.radius &&
        withinZ(p.z, shape.minZ, shape.maxZ)
      );
    case 'poly':
      return withinZ(p.z, shape.minZ, shape.maxZ) && pointInPolygon(p, shape.points);
  }
}

export function shapeContains(shape: ZoneShape, p: Vec3): boolean {
  return shape.type === 'combo' ? shape.parts.some((part) => inSimple(part, p)) : inSimple(shape, p);
}

function boundsOfSimple(shape: SimpleZoneShape): Bounds {
  switch (shape.type) {
    case 'sphere':
    case 'cylinder': {
      const { x, y } = shape.center;
      return {
        minX: x - shape.radius,
        minY: y - shape.radius,
        maxX: x + shape.radius,
        maxY: y + shape.radius,
      };
    }
    case 'box': {
      const h = (shape.heading * Math.PI) / 180;
      const fx = -Math.sin(h) * (shape.length / 2);
      const fy = Math.cos(h) * (shape.length / 2);
      const rx = Math.cos(h) * (shape.width / 2);
      const ry = Math.sin(h) * (shape.width / 2);
      const ex = Math.abs(fx) + Math.abs(rx);
      const ey = Math.abs(fy) + Math.abs(ry);
      return {
        minX: shape.center.x - ex,
        minY: shape.center.y - ey,
        maxX: shape.center.x + ex,
        maxY: shape.center.y + ey,
      };
    }
    case 'poly':
      return {
        minX: Math.min(...shape.points.map((q) => q.x)),
        minY: Math.min(...shape.points.map((q) => q.y)),
        maxX: Math.max(...shape.points.map((q) => q.x)),
        maxY: Math.max(...shape.points.map((q) => q.y)),
      };
  }
}

export function shapeBounds(shape: ZoneShape): Bounds {
  if (shape.type !== 'combo') return boundsOfSimple(shape);
  const all = shape.parts.map(boundsOfSimple);
  return {
    minX: Math.min(...all.map((b) => b.minX)),
    minY: Math.min(...all.map((b) => b.minY)),
    maxX: Math.max(...all.map((b) => b.maxX)),
    maxY: Math.max(...all.map((b) => b.maxY)),
  };
}

/** Grid index: a lookup only tests the zones whose bounds touch the point's cell. */
export class ZoneIndex<T extends { shape: ZoneShape }> {
  private readonly cells = new Map<string, Set<string>>();
  private readonly items = new Map<string, { value: T; keys: string[] }>();

  constructor(private readonly cellSize: number) {}

  private cell(x: number, y: number): [number, number] {
    return [Math.floor(x / this.cellSize), Math.floor(y / this.cellSize)];
  }

  set(id: string, value: T): void {
    this.delete(id);
    const b = shapeBounds(value.shape);
    const [x0, y0] = this.cell(b.minX, b.minY);
    const [x1, y1] = this.cell(b.maxX, b.maxY);
    const keys: string[] = [];
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const key = `${x}:${y}`;
        keys.push(key);
        let set = this.cells.get(key);
        if (!set) this.cells.set(key, (set = new Set()));
        set.add(id);
      }
    }
    this.items.set(id, { value, keys });
  }

  delete(id: string): void {
    const item = this.items.get(id);
    if (!item) return;
    for (const key of item.keys) {
      const set = this.cells.get(key);
      set?.delete(id);
      if (set?.size === 0) this.cells.delete(key);
    }
    this.items.delete(id);
  }

  get(id: string): T | undefined {
    return this.items.get(id)?.value;
  }

  get size(): number {
    return this.items.size;
  }

  entries(): [string, T][] {
    return [...this.items].map(([id, item]) => [id, item.value]);
  }

  /** Zones containing the point, filtered by `accept`. */
  at(p: Vec3, accept: (value: T) => boolean = () => true): [string, T][] {
    const [cx, cy] = this.cell(p.x, p.y);
    const ids = this.cells.get(`${cx}:${cy}`);
    if (!ids) return [];
    const out: [string, T][] = [];
    for (const id of ids) {
      const value = this.items.get(id)!.value;
      if (accept(value) && shapeContains(value.shape, p)) out.push([id, value]);
    }
    return out;
  }

  /** True if any zone's bounds touch the point's cell or one of its 8 neighbours. */
  near(p: Vec3): boolean {
    const [cx, cy] = this.cell(p.x, p.y);
    for (let x = cx - 1; x <= cx + 1; x++)
      for (let y = cy - 1; y <= cy + 1; y++) if (this.cells.has(`${x}:${y}`)) return true;
    return false;
  }
}
