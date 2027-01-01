/**
 * Runs in the page before anything else of the site, and only counts: frames, long tasks, presses, and what the
 * graphics chip is asked to draw. The counts prove that the work really happened while it was measured.
 */
export function probe() {
  const gl = { draws: 0, triangles: 0, textures: 0, textureMB: 0 },
    sizes = new WeakMap(),
    bound = new WeakMap();
  const nextFrame = window.requestAnimationFrame.bind(window);
  const speed = {
    gl,
    asked: 0,
    frames: [],
    long: [],
    presses: [],
    shift: 0,
    first: 0,
    largest: 0,
    largestIs: "",
    chapter: "",
    nextFrame,
  };
  window.speed = speed;
  // Until 2 Jan 2027 the trip started by itself after 7 quiet seconds, and bench also measures versions from before
  try {
    sessionStorage.setItem("trip-offered", "1");
  } catch {
    /* a page without storage does not offer it either */
  }
  window.requestAnimationFrame = (run) => {
    speed.asked++;
    return nextFrame(run);
  };

  const proto = WebGL2RenderingContext.prototype;
  const wrap = (name, before) => {
    const real = proto[name];
    proto[name] = function (...args) {
      before.call(this, args);
      return real.apply(this, args);
    };
  };
  const drawn = (mode, count, times = 1) => {
    gl.draws++;
    if (mode === 4) gl.triangles += (count / 3) * times;
    else if (mode === 5 || mode === 6) gl.triangles += (count - 2) * times;
  };
  wrap("drawArrays", ([mode, , count]) => drawn(mode, count));
  wrap("drawElements", ([mode, count]) => drawn(mode, count));
  wrap("drawArraysInstanced", ([mode, , count, times]) => drawn(mode, count, times));
  wrap("drawElementsInstanced", ([mode, count, , , times]) => drawn(mode, count, times));
  wrap("bindTexture", function ([, texture]) {
    bound.set(this, texture);
  });
  const sized = (context, mb) => {
    const t = bound.get(context);
    if (!t) return;
    if (!sizes.has(t)) gl.textures++;
    gl.textureMB += mb - (sizes.get(t) ?? 0);
    sizes.set(t, mb);
  };
  // About 4 bytes for each point, and a third more for the smaller copies. An estimate, the same for both sides.
  wrap("texStorage2D", function ([, levels, , w, h]) {
    sized(this, (w * h * 4 * (levels > 1 ? 1.33 : 1)) / 1e6);
  });
  wrap("texImage2D", function ([, level, , w, h, , , , source]) {
    if (level === 0) sized(this, ((source?.width ?? w) * (source?.height ?? h) * 4) / 1e6 || 0);
  });
  wrap("deleteTexture", ([t]) => {
    if (t && sizes.has(t)) {
      gl.textures--;
      gl.textureMB -= sizes.get(t);
      sizes.delete(t);
    }
  });

  const watch = (type, seen, more) =>
    new PerformanceObserver((list) => list.getEntries().forEach(seen)).observe({ type, buffered: true, ...more });
  watch("longtask", (e) => speed.long.push({ at: e.startTime, ms: e.duration, chapter: speed.chapter }));
  watch("paint", (e) => {
    if (e.name === "first-contentful-paint") speed.first = e.startTime;
  });
  watch("largest-contentful-paint", (e) => {
    speed.largest = e.startTime;
    speed.largestIs = `${e.element?.tagName ?? "?"} ${(e.element?.textContent ?? "").trim().slice(0, 40)}`;
  });
  watch("layout-shift", (e) => {
    if (!e.hadRecentInput) speed.shift += e.value;
  });
  watch(
    "event",
    (e) => {
      if (e.interactionId)
        speed.presses.push({
          id: e.interactionId,
          at: e.startTime,
          ms: e.duration,
          waited: e.processingStart - e.startTime,
          worked: e.processingEnd - e.processingStart,
        });
    },
    { durationThreshold: 16 },
  );

  /** Is the 3D world drawn, or the flat picture? The old version had one scene in the opening and one in the harbour. */
  speed.world = () => {
    const now = document.querySelector(".world")?.getAttribute("data-world");
    if (now) return now;
    const scene = document.querySelector("canvas[data-scene]")?.getAttribute("data-scene"),
      harbour = document.querySelector(".hb-stage")?.getAttribute("data-mode");
    if (!scene || harbour === "list") return "flat";
    return harbour === "sea" ? "afloat" : scene;
  };
  /** Points drawn for each point of the page: 1.5 is sharp, 0.65 is the lowest before it turns flat */
  speed.sharpness = () => {
    const seen = [...document.querySelectorAll("canvas")].filter((c) => {
      const box = c.getBoundingClientRect();
      return box.width > 200 && box.bottom > 0 && box.top < window.innerHeight;
    });
    return seen.length ? Math.min(...seen.map((c) => c.width / c.clientWidth)) : null;
  };
  /** Writes down every frame until told to stop. `step` moves the page first. */
  speed.record = async (step) => {
    const began = performance.now();
    for (let last = began, going = true; going;) {
      const now = await new Promise(nextFrame);
      speed.frames.push({
        chapter: speed.chapter,
        ms: now - last,
        sharp: speed.frames.length % 15 ? undefined : speed.sharpness(),
      });
      last = now;
      going = step(Math.max(0, now - began));
    }
  };
}

/** Counts how often React runs each part again, through the door it keeps for its own developer tools. Names are gone in the built site, so a part is called by its first element. */
export function countRenders() {
  window.renders = {};
  const label = (fiber) => {
    let f = fiber;
    while (f && typeof f.type !== "string") f = f.child;
    return f ? `${f.type}.${String(f.memoizedProps?.className ?? "").split(" ")[0]}` : "nothing";
  };
  const walk = (fiber) => {
    for (let f = fiber; f; f = f.sibling) {
      const old = f.alternate;
      if (typeof f.type === "function" && old && f.flags & 1) {
        const name = label(f);
        window.renders[name] = (window.renders[name] ?? 0) + 1;
      }
      if (!old || f.child !== old.child) walk(f.child);
    }
  };
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    supportsFiber: true,
    renderers: new Map(),
    inject: () => 1,
    onCommitFiberUnmount() {},
    onCommitFiberRoot(_, root) {
      window.renders.commits = (window.renders.commits ?? 0) + 1;
      walk(root.current.child);
    },
  };
}
