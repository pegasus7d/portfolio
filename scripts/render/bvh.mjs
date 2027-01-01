/**
 * Sorts all triangles into a tree of boxes, so a ray of light only asks the few triangles on its way.
 * Each node holds the boxes of its two children: four groups of four numbers, as the graphics chip reads them.
 */
const BINS = 16,
  LEAF = 4,
  ON_THE_WAY = 1.2;

/** `corners` holds nine numbers for each triangle. Gives back the nodes, and the order the triangles have to lie in. */
export function plant(corners) {
  const count = corners.length / 9,
    order = new Uint32Array(count),
    low = new Float32Array(count * 3),
    high = new Float32Array(count * 3),
    middle = new Float32Array(count * 3);
  for (let t = 0; t < count; t++) {
    order[t] = t;
    for (let k = 0; k < 3; k++) {
      const a = corners[t * 9 + k],
        b = corners[t * 9 + 3 + k],
        c = corners[t * 9 + 6 + k];
      low[t * 3 + k] = Math.min(a, b, c);
      high[t * 3 + k] = Math.max(a, b, c);
      middle[t * 3 + k] = (low[t * 3 + k] + high[t * 3 + k]) / 2;
    }
  }
  const nodes = [];
  const around = (from, to) => {
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++)
      for (let k = 0, t = order[i] * 3; k < 3; k++) {
        if (low[t + k] < box[k]) box[k] = low[t + k];
        if (high[t + k] > box[3 + k]) box[3 + k] = high[t + k];
      }
    return box;
  };
  const skin = (b) => {
    const x = b[3] - b[0],
      y = b[4] - b[1],
      z = b[5] - b[2];
    return x < 0 ? 0 : x * y + y * z + z * x;
  };
  /** The best place to cut a group in two, or nothing when it is better left whole */
  const cut = (from, to, box) => {
    const n = to - from;
    if (n <= 2) return undefined;
    let best = n * skin(box),
      found;
    for (let k = 0; k < 3; k++) {
      let a = Infinity,
        b = -Infinity;
      for (let i = from; i < to; i++) {
        const m = middle[order[i] * 3 + k];
        if (m < a) a = m;
        if (m > b) b = m;
      }
      if (b - a < 1e-7) continue;
      const bins = Array.from({ length: BINS }, () => ({
          n: 0,
          box: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity],
        })),
        scale = BINS / (b - a);
      for (let i = from; i < to; i++) {
        const t = order[i] * 3,
          bin = bins[Math.min(BINS - 1, Math.floor((middle[t + k] - a) * scale))];
        bin.n++;
        for (let j = 0; j < 3; j++) {
          if (low[t + j] < bin.box[j]) bin.box[j] = low[t + j];
          if (high[t + j] > bin.box[3 + j]) bin.box[3 + j] = high[t + j];
        }
      }
      const join = (x, y) => {
        for (let j = 0; j < 3; j++) {
          x[j] = Math.min(x[j], y[j]);
          x[3 + j] = Math.max(x[3 + j], y[3 + j]);
        }
      };
      const right = new Float64Array(BINS),
        box2 = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (let i = BINS - 1, m = 0; i > 0; i--) {
        m += bins[i].n;
        join(box2, bins[i].box);
        right[i] = m * skin(box2);
      }
      const box1 = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (let i = 0, m = 0; i < BINS - 1; i++) {
        m += bins[i].n;
        join(box1, bins[i].box);
        const cost = ON_THE_WAY * skin(box) + m * skin(box1) + right[i + 1];
        if (m && m < n && (cost < best || (n > LEAF && !found))) {
          best = cost;
          found = { k, at: a + (i + 1) / scale };
        }
      }
    }
    return found;
  };
  const split = (from, to, { k, at }) => {
    let i = from,
      j = to - 1;
    while (i <= j)
      if (middle[order[i] * 3 + k] < at) i++;
      else {
        const t = order[i];
        order[i] = order[j];
        order[j--] = t;
      }
    // Numbers that are almost the same can all land on one side
    return i === from || i === to ? (from + to) >> 1 : i;
  };
  const root = { from: 0, to: count, box: around(0, count), at: 0 },
    todo = [root];
  nodes.push(new Float32Array(16));
  while (todo.length) {
    const { from, to, box, at } = todo.pop(),
      where = cut(from, to, box),
      middleAt = where ? split(from, to, where) : Math.max(from + 1, (from + to) >> 1);
    [
      [from, middleAt],
      [middleAt, to],
    ].forEach(([a, b], side) => {
      const own = around(a, b),
        leaf = b - a <= LEAF && !(b - a > 2 && cut(a, b, own)),
        o = side * 8;
      let child = a;
      if (!leaf) {
        child = nodes.length;
        nodes.push(new Float32Array(16));
        todo.push({ from: a, to: b, box: own, at: child });
      }
      nodes[at].set([own[0], own[1], own[2], child, own[3], own[4], own[5], leaf ? b - a : 0], o);
    });
  }
  const tree = new Float32Array(nodes.length * 16);
  nodes.forEach((n, i) => tree.set(n, i * 16));
  return { tree, order };
}
