import { isLight } from "./light";
import { report } from "./report";

/** Anything a scene can draw. The 3D worlds behind this do not know about React or the page. */
export interface Picture {
  resize(width: number, height: number, ratio: number): void;
  dispose(): void;
}
interface Options<P extends Picture> {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Sharpness to start with. It goes down by itself on a device that cannot keep up. */
  ratio: number;
  /** How far away it may be before it starts loading, as an IntersectionObserver margin */
  near: string;
  /** Seconds already on the clock, so the first frame is not a beginning */
  from?: number;
  load(): Promise<P>;
  draw(picture: P, seconds: number, still: boolean): void;
  /** "ready" once it can be shown; "flat" when this device should get the plain version instead */
  onMode(mode: "ready" | "flat"): void;
}

/** A real graphics chip, or a processor pretending to be one? */
function canDraw3D() {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|software|basic render/i.test(name);
}

const LOWEST = 0.65;

/**
 * Runs a 3D scene: loads it shortly before it is needed, draws only while it is on screen,
 * holds still for people who want less motion, lowers its own sharpness to stay smooth, and
 * gives up politely. Every scene on the site goes through here, so they all behave the same.
 */
export function runScene<P extends Picture>({ host, canvas, near, from = 0, load, draw, onMode, ...options }: Options<P>) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let picture: P | undefined, ratio = options.ratio, gone = false, seen = false, frame = 0, last = 0, seconds = from, slow = 0, frames = 0, broken = false;

  /** Our own mistake, not a weak device: say so, and show the plain version */
  const fail = (error: unknown) => { broken = true; console.error(error); report(error); if (!gone) onMode("flat"); };
  const show = () => {
    if (!picture || broken) return;
    try { draw(picture, seconds, calm.matches); } catch (error) { fail(error); }
  };
  const resize = () => { picture?.resize(host.clientWidth, host.clientHeight, ratio); show(); };
  const tick = (now: number) => {
    const ms = Math.min(now - last, 100);
    last = now;
    seconds += ms / 1000;
    // Ignore the first moments, while the page is still settling
    if (++frames > 36) slow = ms > 25 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 26) {
      slow = 0;
      if (ratio <= LOWEST) { onMode("flat"); return; }
      ratio = Math.max(LOWEST, ratio * 0.8);
      resize();
    }
    show();
    if (!broken) frame = requestAnimationFrame(tick);
  };
  const play = () => {
    cancelAnimationFrame(frame);
    if (!picture || broken || !seen || document.hidden) return;
    if (calm.matches) { show(); return; }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const start = async () => {
    try {
      if (isLight() || !canDraw3D()) { onMode("flat"); return; }
      const made = await load();
      if (gone) { made.dispose(); return; }
      picture = made;
      resize();
      if (broken) return;
      onMode("ready");
      play();
    } catch (error) { fail(error); }
  };
  /** Runs something once the page has a free moment, and returns the way to call that off */
  const idle = (run: () => void) => {
    if ("requestIdleCallback" in window) { const id = window.requestIdleCallback(run, { timeout: 1500 }); return () => window.cancelIdleCallback(id); }
    const id = setTimeout(run, 300);
    return () => clearTimeout(id);
  };
  let callOff: (() => void) | undefined;
  const lost = (e: Event) => { e.preventDefault(); onMode("flat"); };
  const close = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return;
    close.disconnect();
    callOff = idle(() => void start());
  }, { rootMargin: near });
  const sight = new IntersectionObserver(([entry]) => { seen = entry?.isIntersecting ?? false; play(); });
  const sizes = new ResizeObserver(resize);
  close.observe(host); sight.observe(host); sizes.observe(host);
  canvas.addEventListener("webglcontextlost", lost);
  document.addEventListener("visibilitychange", play);
  calm.addEventListener("change", play);

  return {
    /** Draw once more after something changed while holding still */
    refresh: () => { if (calm.matches) show(); },
    picture: () => picture,
    visible: () => seen,
    stop() {
      gone = true;
      callOff?.();
      cancelAnimationFrame(frame);
      close.disconnect(); sight.disconnect(); sizes.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", play);
      calm.removeEventListener("change", play);
      picture?.dispose();
    },
  };
}
