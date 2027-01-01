/** Runs inside the hidden browser: builds a place, and lets the graphics chip follow light through it, a few rounds at a time. */
import { Matrix4, Vector3 } from "three";
import { aboard } from "./aboard.mjs";
import { adrift } from "./adrift.mjs";
import { gather } from "./gather.mjs";
import { indoors } from "./indoors.mjs";
import { live } from "./live.mjs";
import { PLACES } from "./places.mjs";
import { ACROSS, FRAGMENT, MOST_LAMPS, MOST_MARKS } from "./tracer.mjs";

const TILE = 384;
let gl,
  program,
  size,
  where,
  rounds = 0;
const need = (thing, what) => {
  if (!thing)
    throw new Error(
      `This graphics chip cannot make the pictures: ${what}. Run it on a Mac with Metal, not on a processor pretending to be a chip.`,
    );
  return thing;
};

function shader(type, text) {
  const s = gl.createShader(type);
  gl.shaderSource(s, text);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s),
      line = Number(/0:(\d+)/.exec(log)?.[1]);
    throw new Error(
      `${log}\n${text
        .split("\n")
        .slice(Math.max(0, line - 3), line + 2)
        .join("\n")}`,
    );
  }
  return s;
}
function numbers(data, unit, name) {
  const high = Math.ceil(data.length / 4 / ACROSS),
    full = new Float32Array(ACROSS * high * 4);
  full.set(data);
  picture(full, ACROSS, high, gl.RGBA32F, gl.RGBA, unit, name);
}
function picture(data, wide, high, inside, format, unit, name) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, inside, wide, high, 0, format, gl.FLOAT, data);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
    [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.uniform1i(where(name), unit);
}

/** The stencils for the crates: the logo where there is one, and the word, as a crew would press them on */
async function stencils(marks) {
  const side = 512,
    c = document.createElement("canvas"),
    g = c.getContext("2d");
  c.width = side * MOST_MARKS;
  c.height = side;
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const [i, [word, logo]] of marks.entries()) {
    const x = side * (i + 0.5);
    g.letterSpacing = "10px";
    g.font = '700 100px "DIN Condensed", "Arial Narrow", sans-serif';
    const big = Math.min(logo ? 118 : 210, (100 * 440) / g.measureText(word.toUpperCase()).width);
    if (logo) {
      const image = new Image(300, 300);
      image.src = `/icons/${logo}.svg`;
      await image.decode();
      const s = Math.min(290 / image.naturalWidth, 290 / image.naturalHeight),
        w = image.naturalWidth * s,
        h = image.naturalHeight * s;
      g.drawImage(image, x - w / 2, 175 - h / 2, w, h);
    }
    g.font = `700 ${big}px "DIN Condensed", "Arial Narrow", sans-serif`;
    g.fillText(word.toUpperCase(), x, logo ? 420 : 262);
    if (!logo) for (const y of [116, 396]) g.fillRect(x - 200, y, 400, 9);
    // The thin bridges that hold a stencil together
    for (let k = -3; k <= 3; k++) g.clearRect(x + k * 61 - 3, logo ? 345 : 130, 6, logo ? 150 : 260);
  }
  const seen = g.getImageData(0, 0, c.width, c.height).data,
    ink = new Uint8Array(c.width * side);
  for (let y = 0; y < side; y++)
    for (let i = 0; i < c.width; i++) ink[(side - 1 - y) * c.width + i] = seen[(y * c.width + i) * 4 + 3];
  gl.activeTexture(gl.TEXTURE8);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, c.width, side, 0, gl.RED, gl.UNSIGNED_BYTE, ink);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.uniform1i(where("uMarks"), 8);
}

/** Builds the place. `change` can move the eye or the light for a try. */
window.build = async (name, wide, high, change = {}, before) => {
  const place = { ...PLACES[name], ...change },
    began = performance.now(),
    all = gather(),
    scene = await (place.ship ? aboard : place.boat ? adrift : indoors)(all, place),
    packed = all.pack(),
    lens = Math.tan((place.lens * Math.PI) / 360);
  size = [wide, high];
  const canvas = document.createElement("canvas");
  gl = need(canvas.getContext("webgl2", { powerPreference: "high-performance" }), "no WebGL 2");
  const info = gl.getExtension("WEBGL_debug_renderer_info"),
    chip = gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
  need(!/swiftshader|llvmpipe|software/i.test(chip), `it is ${chip}`);
  need(gl.getExtension("EXT_color_buffer_float"), "no exact colours");
  need(gl.getExtension("EXT_float_blend"), "it cannot add exact colours");
  program = gl.createProgram();
  gl.attachShader(
    program,
    shader(
      gl.VERTEX_SHADER,
      "#version 300 es\nvoid main(){ gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.); }",
    ),
  );
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  need(gl.getProgramParameter(program, gl.LINK_STATUS), gl.getProgramInfoLog(program));
  gl.useProgram(program);
  where = (n) => gl.getUniformLocation(program, n);
  numbers(packed.tree, 0, "uTree");
  numbers(packed.shapes, 1, "uShapes");
  numbers(packed.skins, 2, "uSkins");
  numbers(packed.frames, 3, "uFrames");
  picture(scene.shore, scene.shore.length, 1, gl.R32F, gl.RED, 4, "uShore");

  await stencils(place.ship?.marks ?? []);

  if (scene.lamps.length > MOST_LAMPS)
    throw new Error(
      `${scene.lamps.length} lamps are too many: the most is ${MOST_LAMPS}. Take some away in places.mjs or raise MOST_LAMPS.`,
    );
  gl.uniform1i(where("uLamps"), scene.lamps.length);
  gl.uniform4fv(
    where("uLampAt"),
    scene.lamps.flatMap((l) => [...l.p.toArray(), l.r]),
  );
  gl.uniform3fv(
    where("uLampIs"),
    scene.lamps.flatMap((l) => l.light),
  );
  const turn = new Matrix4()
      .lookAt(scene.eye, scene.to, new Vector3(0, 1, 0))
      .multiply(new Matrix4().makeRotationZ(place.roll ?? 0)).elements,
    sun = new Vector3(...(place.moon ?? [-0.5, 0.55, -0.6])).normalize(),
    beam = new Vector3(...place.beam).normalize();
  gl.uniformMatrix3fv(where("uTurn"), false, [
    turn[0],
    turn[1],
    turn[2],
    turn[4],
    turn[5],
    turn[6],
    turn[8],
    turn[9],
    turn[10],
  ]);
  gl.uniform3fv(where("uEye"), scene.eye.toArray());
  gl.uniform3fv(where("uLamp"), scene.lamp.toArray());
  gl.uniform3fv(where("uSun"), sun.toArray());
  gl.uniform3fv(where("uBeamA"), beam.toArray());
  gl.uniform3f(where("uBeamB"), -beam.x, beam.y, -beam.z);
  gl.uniform3f(where("uWarm"), 1, 0.8, 0.52);
  gl.uniform2f(where("uSize"), wide, high);
  gl.uniform2f(where("uShift"), ...(place.shift ?? [0, 0]));
  gl.uniform1f(where("uPool"), 1);
  const dials = {
    uLens: lens,
    uFocus: place.focus,
    uOpen: place.open,
    uSkyLight: 1.5,
    uGlow: 0.00034,
    uBeam: 300,
    uMist: 1,
    uFog: 0,
    uTime: 40,
    ...place.dials,
  };
  for (const [k, v] of Object.entries(dials)) gl.uniform1f(where(k), v);
  gl.uniform3fv(where("uMoon"), place.moonlight ?? [0.85, 1.3, 2.1]);

  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  // Light so far, the colour of what is seen, and its shape: the last two help to clean the picture afterwards
  // One layer at a time: all three together are 250 MB for a large picture, and the browser gave up on that
  let first;
  for (const k of [0, 1, 2]) {
    const layer = before ? new Float32Array(await (await fetch(`${before}/${k}`)).arrayBuffer()) : undefined;
    first ??= layer;
    gl.activeTexture(gl.TEXTURE5 + k);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, wide, high, 0, gl.RGBA, gl.FLOAT, layer ?? null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0 + k,
      gl.TEXTURE_2D,
      gl.getParameter(gl.TEXTURE_BINDING_2D),
      0,
    );
  }
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
  need(gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE, "no place for the light");
  gl.viewport(0, 0, wide, high);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.enable(gl.SCISSOR_TEST);
  rounds = first ? Math.round(first[3]) : 0;
  /** Where a place stands in the picture, as shares of its width and height */
  const inPicture = (p) => {
    const to = p.clone().sub(scene.eye),
      [right, up, back] = [0, 4, 8].map((k) => to.dot(new Vector3(turn[k], turn[k + 1], turn[k + 2])));
    return back < 0 ? [0.5 + right / -back / lens / (wide / high) / 2, 0.5 - up / -back / lens / 2] : [-1, -1];
  };
  // The lamp that gives the eye the most light: a page lets this one flicker
  const shine = (l) => l.light[0] / l.p.distanceToSquared(scene.eye),
    near = scene.lamps
      .filter((l) => inPicture(l.p).every((v) => v > 0 && v < 1))
      .sort((a, b) => shine(b) - shine(a))[0];
  return {
    light: inPicture(scene.lamp),
    flame: near ? inPicture(near.p) : [-1, -1],
    triangles: packed.count,
    lamps: scene.lamps.length,
    rounds,
    chip,
    seconds: (performance.now() - began) / 1000,
  };
};

/** Waits until the chip is done, so nothing piles up and the screen of the Mac stays smooth */
async function settled() {
  const wait = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  while (gl.clientWaitSync(wait, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((next) => setTimeout(next, 1));
  gl.deleteSync(wait);
}
/** Adds rounds of light until there are `most`, or the time is up. Returns how many there are now. */
window.more = async (most, milliseconds) => {
  const end = performance.now() + milliseconds,
    [wide, high] = size;
  while (rounds < most && performance.now() < end) {
    gl.uniform1i(where("uRound"), rounds);
    for (let y = 0; y < high; y += TILE)
      for (let x = 0; x < wide; x += TILE) {
        gl.scissor(x, y, TILE, TILE);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        await settled();
      }
    if (gl.getError() || gl.isContextLost())
      throw new Error(
        "The graphics chip gave up in the middle of a picture. Try again when the Mac is less busy, or make TILE in page.mjs smaller.",
      );
    rounds++;
  }
  return rounds;
};
window.hand = async (address) => {
  const [wide, high] = size,
    layer = new Float32Array(wide * high * 4);
  for (const k of [0, 1, 2]) {
    gl.readBuffer(gl.COLOR_ATTACHMENT0 + k);
    gl.readPixels(0, 0, wide, high, gl.RGBA, gl.FLOAT, layer);
    await fetch(`${address}/${k}`, { method: "PUT", body: layer });
  }
};
/** The live world of the home page from the same place */
window.live = async (name, wide, high, change = {}) => {
  const place = { ...PLACES[name], ...change };
  return live(place, await aboard(gather(), place), wide, high);
};
window.ready = true;
