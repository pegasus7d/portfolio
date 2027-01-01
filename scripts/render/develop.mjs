/** Turns collected light into a picture, like a photo in a darkroom: cleans it, lets bright things glow, and sets the tones. */

/**
 * A dot much brighter than its neighbours is one lucky ray, not a thing. It gets the brightness of the second brightest
 * neighbour. Real small lights, such as a star or a bulb, cover more than one dot and stay. On the island nothing is that
 * bright, and lucky rays lie close together there, so a dot is measured against the middle one of its neighbours.
 */
function calmDown(light, shape, wide, high) {
  const was = light.slice(),
    bright = (i) => Math.max(was[i * 4], was[i * 4 + 1], was[i * 4 + 2]),
    around = new Float32Array(8);
  for (let y = 1; y < high - 1; y++)
    for (let x = 1; x < wide - 1; x++) {
      const i = y * wide + x,
        own = bright(i),
        far = shape[i * 4 + 3];
      let n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) if (dx || dy) around[n++] = bright(i + dy * wide + dx);
      const most = around.sort()[far > 100 && far < 5000 ? 4 : 6] * 1.6 + 0.004;
      if (own > most) for (let k = 0; k < 3; k++) light[i * 4 + k] *= most / own;
    }
}

/** Takes the last grain out. It looks at neighbours, and only mixes those with the same surface, direction and brightness. */
function clean(light, skin, shape, wide, high, { passes = 3, strength = 1 } = {}) {
  const n = wide * high,
    KERNEL = [1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16];
  let from = new Float32Array(n * 3),
    to = new Float32Array(n * 3);
  // Without the colour of the surface, so its grain and nails stay sharp. Logarithms keep a bright dot from flooding its neighbours.
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) from[i * 3 + k] = Math.log2(1e-4 + light[i * 4 + k] / Math.max(0.02, skin[i * 4 + k]));
  for (let pass = 0; pass < passes; pass++) {
    const gap = 1 << pass,
      tight = (0.55 * strength) / (1 + pass * 0.9);
    for (let y = 0; y < high; y++)
      for (let x = 0; x < wide; x++) {
        const i = y * wide + x,
          far = shape[i * 4 + 3];
        let r = 0,
          g = 0,
          b = 0,
          sum = 0;
        for (let dy = -2; dy <= 2; dy++) {
          const yy = y + dy * gap;
          if (yy < 0 || yy >= high) continue;
          for (let dx = -2; dx <= 2; dx++) {
            const xx = x + dx * gap;
            if (xx < 0 || xx >= wide) continue;
            const j = yy * wide + xx,
              dot =
                shape[i * 4] * shape[j * 4] + shape[i * 4 + 1] * shape[j * 4 + 1] + shape[i * 4 + 2] * shape[j * 4 + 2];
            const a = Math.abs(far - shape[j * 4 + 3]) / (0.01 * far * gap + 0.002),
              l =
                (from[i * 3] - from[j * 3]) * 0.3 +
                (from[i * 3 + 1] - from[j * 3 + 1]) * 0.6 +
                (from[i * 3 + 2] - from[j * 3 + 2]) * 0.1;
            const c = Math.abs(skin[i * 4 + 1] - skin[j * 4 + 1]) / 0.05,
              turned = far > 5000 ? 0 : Math.max(0, 1 - dot) * 40,
              w = KERNEL[dx + 2] * KERNEL[dy + 2] * Math.exp(-a - turned - c - (l * l) / (tight * tight));
            r += from[j * 3] * w;
            g += from[j * 3 + 1] * w;
            b += from[j * 3 + 2] * w;
            sum += w;
          }
        }
        to[i * 3] = r / sum;
        to[i * 3 + 1] = g / sum;
        to[i * 3 + 2] = b / sum;
      }
    [from, to] = [to, from];
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++)
    out[i] = Math.max(0, (2 ** from[i] - 1e-4) * Math.max(0.02, skin[Math.floor(i / 3) * 4 + (i % 3)]));
  return out;
}

/** Bright things light up the lens around them: the picture made smaller and smaller, and added back softly */
function glow(picture, wide, high, most) {
  const levels = [];
  let from = picture,
    w = wide,
    h = high;
  for (let level = 0; level < 7 && Math.min(w, h) > 8; level++) {
    const W = Math.ceil(w / 2),
      H = Math.ceil(h / 2),
      to = new Float32Array(W * H * 3);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        for (let k = 0; k < 3; k++) {
          let s = 0,
            m = 0;
          for (let dy = -1; dy <= 2; dy++)
            for (let dx = -1; dx <= 2; dx++) {
              const q = (dx === 0 || dx === 1 ? 3 : 1) * (dy === 0 || dy === 1 ? 3 : 1),
                v =
                  from[
                    (Math.min(h - 1, Math.max(0, y * 2 + dy)) * w + Math.min(w - 1, Math.max(0, x * 2 + dx))) * 3 + k
                  ];
              s += Math.min(v, most) * q;
              m += q;
            }
          to[(y * W + x) * 3 + k] = s / m;
        }
    levels.push({ data: to, w: W, h: H });
    from = to;
    w = W;
    h = H;
  }
  for (let level = levels.length - 2; level >= 0; level--) {
    const a = levels[level],
      b = levels[level + 1],
      up = enlarge(b, a.w, a.h);
    for (let i = 0; i < a.data.length; i++) a.data[i] = a.data[i] * 0.5 + up[i] * 0.72;
  }
  return enlarge(levels[0], wide, high);
}
function enlarge({ data, w, h }, wide, high) {
  const out = new Float32Array(wide * high * 3);
  for (let y = 0; y < high; y++) {
    const v = Math.min(h - 1, Math.max(0, ((y + 0.5) * h) / high - 0.5)),
      y0 = Math.floor(v),
      y1 = Math.min(h - 1, y0 + 1),
      fy = v - y0;
    for (let x = 0; x < wide; x++) {
      const u = Math.min(w - 1, Math.max(0, ((x + 0.5) * w) / wide - 0.5)),
        x0 = Math.floor(u),
        x1 = Math.min(w - 1, x0 + 1),
        fx = u - x0;
      for (let k = 0; k < 3; k++)
        out[(y * wide + x) * 3 + k] =
          (data[(y0 * w + x0) * 3 + k] * (1 - fx) + data[(y0 * w + x1) * 3 + k] * fx) * (1 - fy) +
          (data[(y1 * w + x0) * 3 + k] * (1 - fx) + data[(y1 * w + x1) * 3 + k] * fx) * fy;
    }
  }
  return out;
}

/** From light to a screen: the film curve of the live world (ACES), so both pictures belong together */
function film(r, g, b) {
  const a = 0.59719 * r + 0.35458 * g + 0.04823 * b,
    c = 0.076 * r + 0.90834 * g + 0.01566 * b,
    e = 0.0284 * r + 0.13383 * g + 0.83777 * b,
    f = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081),
    x = f(a),
    y = f(c),
    z = f(e);
  return [
    1.60475 * x - 0.53108 * y - 0.07367 * z,
    -0.10208 * x + 1.10813 * y - 0.00605 * z,
    -0.00327 * x - 0.07276 * y + 1.07602 * z,
  ];
}
const screen = (v) => {
  const c = Math.min(1, Math.max(0, v));
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
};

/** `light` lies upside down, as the graphics chip gives it. Returns bytes, top line first. */
export function develop(
  raw,
  wide,
  high,
  { bright = 1, bloom = 0.1, contrast = 1.06, shade = 0.22, lift = 0.004, cleaning = {} } = {},
) {
  const n = wide * high * 4,
    rounds = raw[3],
    light = raw.slice(0, n).map((v) => v / rounds),
    skin = raw.slice(n, n * 2).map((v) => v / rounds),
    shape = raw.slice(n * 2, n * 3).map((v) => v / rounds);
  calmDown(light, shape, wide, high);
  const calm =
      cleaning.passes === 0
        ? Float32Array.from({ length: wide * high * 3 }, (_, i) => light[Math.floor(i / 3) * 4 + (i % 3)])
        : clean(light, skin, shape, wide, high, cleaning),
    halo = glow(calm, wide, high, 30),
    out = Buffer.alloc(wide * high * 3);
  let seed = 9;
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++) {
      const i = ((high - 1 - y) * wide + x) * 3,
        dx = (x / wide - 0.5) * 2,
        dy = (y / high - 0.5) * 2,
        dim = bright * (1 - shade * Math.min(1, (dx * dx + dy * dy) * 0.5) ** 1.4),
        c = film(...[0, 1, 2].map((k) => (calm[i + k] * (1 - bloom) + halo[i + k] * bloom) * dim));
      for (let k = 0; k < 3; k++) {
        const v = screen(c[k]),
          s =
            lift * (k + 1) +
            (1 - lift * (k + 1)) * (v < 0.5 ? 0.5 * (2 * v) ** contrast : 1 - 0.5 * (2 - 2 * v) ** contrast);
        seed = (seed * 16807) % 2147483647;
        out[(y * wide + x) * 3 + k] = Math.min(255, Math.max(0, Math.floor(s * 255 + seed / 2147483647)));
      }
    }
  return out;
}
