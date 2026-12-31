/** Where each project hangs: on a wide sky, and on a tall one */
export const PLACES: Record<string, [number, number, number, number]> = {
  cimba: [27, 30, 28, 20], integrations: [50, 18, 72, 12], "usage-insights": [44, 54, 74, 34], "ask-cimba-tests": [16, 66, 22, 48],
  "command-center": [73, 34, 26, 68], intentflow: [68, 72, 74, 56], "ai-video-studio": [88, 62, 74, 76], "distributed-encode": [85, 14, 32, 84],
};
/**
 * Puts each picked skill at the nearest free spot to the middle of the projects that used it,
 * so no two names touch. Worked out in pixels for a typical wide and tall sky.
 */
export function arrange(skills: string[], used: Record<string, string[]>, projects: { slug: string; title: string }[], tall: boolean) {
  const [w, h] = tall ? [358, 720] : [976, 480];
  const spot = (p: number[]) => [(p[tall ? 2 : 0] / 100) * w, (p[tall ? 3 : 1] / 100) * h];
  // A project takes up its star and the two lines of text below it
  const taken = projects.filter((p) => PLACES[p.slug]).map((p) => {
    const [x, y] = spot(PLACES[p.slug]);
    return { x, y: y + 20, hw: p.title.length * 3.7, hh: 34 };
  });
  const result: Record<string, [number, number]> = {};
  for (const skill of skills) {
    const at = used[skill].map((slug) => PLACES[slug]).filter(Boolean).map(spot);
    const mid = (k: number) => at.reduce((sum, p) => sum + p[k], 0) / Math.max(1, at.length);
    const mx = mid(0), my = mid(1), hw = skill.length * 3.6 + 12, hh = 16;
    let best = { x: mx, y: my }, near = Infinity;
    for (let y = 24; y <= h - 24; y += 8) {
      for (let x = hw + 8; x <= w - hw - 8; x += 8) {
        const far = (x - mx) ** 2 + (y - my) ** 2;
        if (far < near && !taken.some((o) => Math.abs(x - o.x) < hw + o.hw && Math.abs(y - o.y) < hh + o.hh)) { best = { x, y }; near = far; }
      }
    }
    taken.push({ ...best, hw, hh });
    result[skill] = [Math.round((best.x / w) * 1000) / 10, Math.round((best.y / h) * 1000) / 10];
  }
  return result;
}
