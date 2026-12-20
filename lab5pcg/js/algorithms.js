export const EPS = 1e-7;
export const eq = (a, b) => Math.abs(a - b) <= EPS;
export const lt = (a, b) => a < b - EPS;
export const le = (a, b) => a <= b + EPS;
export const gt = (a, b) => a > b + EPS;
export const ge = (a, b) => a >= b - EPS;

const LEFT = 1, RIGHT = 2, BOTTOM = 4, TOP = 8;

function computeCode(x, y, w) {
  let code = 0;
  if (lt(x, w.xmin)) code |= LEFT;
  else if (gt(x, w.xmax)) code |= RIGHT;
  if (lt(y, w.ymin)) code |= BOTTOM;
  else if (gt(y, w.ymax)) code |= TOP;
  return code;
}

export function sutherlandCohen(seg, w) {
  let x1 = seg.x1, y1 = seg.y1, x2 = seg.x2, y2 = seg.y2;
  let code1 = computeCode(x1, y1, w);
  let code2 = computeCode(x2, y2, w);
  let ops = 0;
  let accept = false;

  if (eq(x1, x2) && eq(y1, y2)) {
    const inside = code1 === 0;
    return inside ? { visible: true, x1, y1, x2, y2, ops } : { visible: false, ops };
  }

  for (let iter = 0; iter < 16; iter++) {
    if ((code1 | code2) === 0) { accept = true; break; }
    if ((code1 & code2) !== 0) break;

    const codeOut = code1 !== 0 ? code1 : code2;
    let x = 0, y = 0;

    if (codeOut & TOP) {
      const dy = y2 - y1;
      if (eq(dy, 0)) break;
      x = x1 + (x2 - x1) * (w.ymax - y1) / dy;
      y = w.ymax;
      ops += 2;
    } else if (codeOut & BOTTOM) {
      const dy = y2 - y1;
      if (eq(dy, 0)) break;
      x = x1 + (x2 - x1) * (w.ymin - y1) / dy;
      y = w.ymin;
      ops += 2;
    } else if (codeOut & RIGHT) {
      const dx = x2 - x1;
      if (eq(dx, 0)) break;
      y = y1 + (y2 - y1) * (w.xmax - x1) / dx;
      x = w.xmax;
      ops += 2;
    } else if (codeOut & LEFT) {
      const dx = x2 - x1;
      if (eq(dx, 0)) break;
      y = y1 + (y2 - y1) * (w.xmin - x1) / dx;
      x = w.xmin;
      ops += 2;
    }

    if (codeOut === code1) {
      x1 = x; y1 = y; code1 = computeCode(x1, y1, w);
    } else {
      x2 = x; y2 = y; code2 = computeCode(x2, y2, w);
    }
  }

  if (!accept) return { visible: false, ops };
  return { visible: true, x1, y1, x2, y2, ops };
}

function polygonOrientation(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    s += (a.x * b.y - b.x * a.y);
  }
  return s >= 0 ? 1 : -1;
}

function pointInConvexPoly(x, y, poly, orient) {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ex = b.x - a.x, ey = b.y - a.y;
    let nx, ny;
    if (orient === 1) { nx = -ey; ny = ex; }
    else { nx = ey; ny = -ex; }
    const v = nx * (x - a.x) + ny * (y - a.y);
    if (lt(v, 0)) return false;
  }
  return true;
}

export function cyrusBeck(seg, poly) {
  if (poly.length < 3) return { visible: false, ops: 0 };
  const orient = polygonOrientation(poly);
  const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
  let t0 = 0, t1 = 1;
  let ops = 0;

  if (eq(dx, 0) && eq(dy, 0)) {
    if (pointInConvexPoly(seg.x1, seg.y1, poly, orient)) {
      return { visible: true, x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2, ops };
    }
    return { visible: false, ops };
  }

  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ex = b.x - a.x, ey = b.y - a.y;
    let nx, ny;
    if (orient === 1) { nx = -ey; ny = ex; }
    else { nx = ey; ny = -ex; }

    const num = nx * (seg.x1 - a.x) + ny * (seg.y1 - a.y);
    const den = nx * dx + ny * dy;
    ops += 4;

    if (eq(den, 0)) {
      if (lt(num, 0)) return { visible: false, ops };
    } else {
      const t = -num / den;
      ops += 1;
      if (gt(den, 0)) {
        if (gt(t, t0)) t0 = t;
      } else {
        if (lt(t, t1)) t1 = t;
      }
    }
  }

  if (gt(t0, t1)) return { visible: false, ops };

  return {
    visible: true,
    x1: seg.x1 + t0 * dx,
    y1: seg.y1 + t0 * dy,
    x2: seg.x1 + t1 * dx,
    y2: seg.y1 + t1 * dy,
    ops: ops + 4
  };
}