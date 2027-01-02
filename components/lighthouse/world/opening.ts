import { CatmullRomCurve3, MathUtils, Vector3 } from "three";
import type { PerspectiveCamera } from "three";
import { itemAt } from "@/lib/list";
import { smooth } from "@/lib/smooth";
import { ISLAND } from "@/components/lighthouse/tower";
import { CLOSE_UP, SHOTS } from "./shots";
import type { Shot } from "./shots";

const LAST = SHOTS.length - 1;
/** All the places on the way, with the close-up of the lamp between the second result and the third */
const WAY = [...SHOTS.slice(0, LAST), CLOSE_UP, itemAt(SHOTS, LAST)];
const path = (points: Shot["from"][]) =>
  new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    false,
    "centripetal",
  );

/** The camera of the opening: past the three results, and then up until the sea is a map. Every place on the way has one picture. */
export function openingFlight(camera: PerspectiveCamera) {
  const from = path(WAY.map((s) => s.from)),
    to = path(WAY.map((s) => s.to)),
    target = new Vector3(),
    end = new Vector3();
  let width = 1,
    height = 1;
  /** On a short phone the words take more of the screen, so the tower goes up, away from them */
  const short = () => (width < height ? Math.max(0, 740 / height - 1) : 0);
  /** Where the middle of a shot sits in the frame */
  const placed = (shot: Shot): [number, number] =>
    width < height ? [shot.phone[0], shot.phone[1] + short() * (shot === SHOTS[0] ? -0.3 : 0.4)] : shot.shift;
  const view = (x: number, y: number) => {
    camera.setViewOffset(width, height, -x * width, y * height, width, height);
  };
  /** The climb: 0 at the last shot, 1 straight above the island, with the island on its mark */
  const climb = (part: number, mark: { x: number; y: number; wide: number }) => {
    const f = smooth(0, 1, part),
      lens = 40,
      tall = Math.max(120, (ISLAND * height) / (mark.wide * width * 2 * Math.tan(MathUtils.degToRad(lens / 2))));
    // Height grows by the same factor each moment, so the climb feels even. A little to the south keeps north up.
    end.set(0, tall, tall * 0.02);
    const { position: p } = camera;
    p.set(MathUtils.lerp(p.x, end.x, f), p.y * (end.y / p.y) ** f, MathUtils.lerp(p.z, end.z, f));
    target.multiplyScalar(1 - f);
    const last = itemAt(SHOTS, LAST),
      [x, y] = placed(last);
    camera.fov = MathUtils.lerp(last.lens, lens, f);
    view(MathUtils.lerp(x, mark.x - 0.5, f), MathUtils.lerp(y, 0.5 - mark.y, f));
  };
  /** Puts the camera where it stands for a point on the flight, without any sway */
  const pose = (at: number, mark: { x: number; y: number; wide: number } | null) => {
    if (at > LAST) {
      pose(LAST, mark);
      climb(at - LAST, mark ?? { x: 0.5, y: 0.45, wide: 0.2 });
      return;
    }
    const i = Math.min(Math.floor(at), LAST - 1);
    // Hold still where there are words, travel in between. The head turns first and the body follows, as people do.
    // Except at the very start, where the camera sets off with the first bit of scrolling: standing still there feels broken.
    const s = Math.min(1, (at - i) / 0.8),
      f = i === 0 ? 0.5 * s + 2 * s ** 2 - 1.5 * s ** 3 : smooth(0.2, i === 1 ? 0.74 : 0.84, at - i),
      look = i === 0 ? f : smooth(0.16, 0.74, at - i);
    // The last leg goes by way of the lamp, so it is twice as long as the others
    const leg = i === LAST - 1 ? 2 : 1;
    from.getPoint((i + f * leg) / (WAY.length - 1), camera.position);
    to.getPoint((i + look * leg) / (WAY.length - 1), target);
    const a = itemAt(SHOTS, i),
      b = itemAt(SHOTS, i + 1),
      near = leg > 1 ? Math.sin(Math.PI * f) : 0;
    // An upright screen is narrow, so the viewer stands further back. Not at the lamp: there is only the lamp to see.
    if (width < height)
      camera.position
        .sub(target)
        .multiplyScalar(MathUtils.lerp(1.8 * (1 + short()), 1.3, near))
        .add(target);
    const [ax, ay] = placed(a),
      [bx, by] = placed(b);
    camera.fov = MathUtils.lerp(MathUtils.lerp(a.lens, b.lens, f), CLOSE_UP.lens, near);
    view(MathUtils.lerp(ax, bx, f), MathUtils.lerp(ay, by, f));
  };
  return {
    target,
    resize(w: number, h: number) {
      width = w;
      height = h;
    },
    pose,
  };
}
