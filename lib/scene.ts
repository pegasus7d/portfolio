import { whenIdle } from "./idle";
import { report } from "./report";
import { ROOM, firstSharpness, keepSharp } from "./sharpness";

/** Anything a scene can draw. The 3D worlds behind this do not know about React or the page. */
export interface Picture {
  resize(width: number, height: number, ratio: number): void;
  dispose(): void;
}
interface Options<P extends Picture> {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Points drawn for each point of the page. Every device begins with `usual`; one that has room for it gets up to `most`. */
  sharp: { usual: number; most: number };
  /** How far away it may be before it starts loading, as an IntersectionObserver margin */
  near: string;
  /** Seconds already on the clock, so the first frame is not a beginning */
  from?: number;
  load(): Promise<P>;
  /** `extras` is how many things beyond the picture itself this device can carry now */
  draw(picture: P, seconds: number, extras: number): void;
  /** "ready" once it can be shown; "flat" when this device should get the plain version instead */
  onMode(mode: "ready" | "flat"): void;
}

/** A real graphics chip, or a processor pretending to be one? */
export function canDraw3D() {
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
 * lowers its own sharpness to stay smooth, and gives up politely. Weak devices and people who
 * want less motion never come here, see components/world/OneWorld.tsx. Every scene on the site goes through here, so they all behave the same.
 */
export function runScene<P extends Picture>({ host, canvas, near, from = 0, sharp, load, draw, onMode }: Options<P>) {
  let picture: P | undefined,
    ratio = sharp.usual,
    sharpness = keepSharp({ ...sharp, start: ratio, least: LOWEST }),
    gone = false,
    seen = false,
    frame = 0,
    last = 0,
    seconds = from,
    frames = 0,
    broken = false;

  /** Asked again after every wait: the visitor can leave in the meantime */
  const left = () => gone;
  /** Our own mistake, not a weak device: say so, and show the plain version */
  const fail = (error: unknown) => {
    broken = true;
    console.error(error);
    report(error);
    if (!gone) onMode("flat");
  };
  const show = () => {
    // While the next page glides in, this one is gone already, and nothing on it can be found any more
    if (!picture || broken || !host.isConnected) return;
    try {
      draw(picture, seconds, sharpness.shown());
    } catch (error) {
      fail(error);
    }
  };
  const resize = () => {
    picture?.resize(host.clientWidth, host.clientHeight, ratio);
    show();
  };
  const tick = (now: number) => {
    const ms = Math.min(now - last, 100);
    last = now;
    seconds += ms / 1000;
    // Ignore the first moments, while the page is still settling
    const then = ++frames > 36 ? sharpness.frame(ms) : "stay";
    if (then === "give up") {
      onMode("flat");
      return;
    }
    if (then === "change" && ratio !== sharpness.now()) {
      ratio = sharpness.now();
      resize();
    }
    show();
    if (!broken) frame = requestAnimationFrame(tick);
  };
  const play = () => {
    cancelAnimationFrame(frame);
    if (!picture || broken || !seen || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  /**
   * Draws a few pictures before anybody sees one, and says how sharp they may be from the beginning. So a strong phone is sharp at
   * once, and a weak one never has to try.
   */
  const measure = async () => {
    const { usual, most } = sharp,
      gl = canvas.getContext("webgl2"),
      point = new Uint8Array(4);
    const timed = async (at: number) => {
      ratio = at;
      resize();
      let best = Infinity;
      for (let i = 0; i < 3; i++) {
        // The page gets its turn in between
        await new Promise((next) => setTimeout(next));
        const began = performance.now();
        show();
        // Reading one point back waits until the chip is really done
        gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, point);
        // The first one also waits for what the change of size left behind
        if (i) best = Math.min(best, performance.now() - began);
      }
      return best;
    };
    if (most <= usual) return usual;
    const small = await timed(usual);
    return firstSharpness(sharp, small, small > ROOM ? small : await timed(most));
  };
  const start = async () => {
    try {
      if (!canDraw3D()) {
        onMode("flat");
        return;
      }
      const made = await load();
      if (gone) {
        made.dispose();
        return;
      }
      picture = made;
      ratio = await measure();
      if (left()) return;
      sharpness = keepSharp({ ...sharp, start: ratio, least: LOWEST });
      resize();
      if (broken) return;
      onMode("ready");
      play();
    } catch (error) {
      fail(error);
    }
  };
  let callOff: (() => void) | undefined;
  const lost = (e: Event) => {
    e.preventDefault();
    onMode("flat");
  };
  const close = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      close.disconnect();
      callOff = whenIdle(() => void start());
    },
    { rootMargin: near },
  );
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry?.isIntersecting ?? false;
    play();
  });
  const sizes = new ResizeObserver(resize);
  close.observe(host);
  sight.observe(host);
  sizes.observe(host);
  canvas.addEventListener("webglcontextlost", lost);
  document.addEventListener("visibilitychange", play);

  return {
    picture: () => picture,
    /** So many extras are ready. They come in one by one, when the picture is sharp and there is room. */
    offer: (extras: number) => sharpness.offer(extras),
    visible: () => seen,
    stop() {
      gone = true;
      callOff?.();
      cancelAnimationFrame(frame);
      close.disconnect();
      sight.disconnect();
      sizes.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", play);
      picture?.dispose();
    },
  };
}
