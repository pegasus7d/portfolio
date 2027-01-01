import Still from "@/components/ui/Still";
import { holds } from "@/lib/invariant";
import { SHIPS } from "./ships";
import "./aboard.css";

/**
 * The top of a project page: on board that project's ship. One still picture, made from the real 3D world, and two
 * lights on it that are only CSS. The words of the page lie on it, so it stands before them in the page.
 */
export default function Aboard({ slug }: { slug: string }) {
  const ship = SHIPS[slug];
  if (
    !holds(
      ship,
      `The project "${slug}" has no ship. Draw one with scripts/render.mjs and add it to components/projects/ships.ts`,
    )
  )
    return null;
  const [x, y] = ship.flame;
  return (
    <div className="ab-scene">
      <div className="ab-frame" style={{ "--x": `${x}%`, "--y": `${y}%`, "--light": `${ship.light}%` }}>
        <Still wide={ship.wide} tall={ship.tall} old={ship.old} seen={ship.seen} width={1440} height={900} />
        <i className="ab-flame" aria-hidden="true" />
        <i className="ab-lamp" aria-hidden="true" />
      </div>
    </div>
  );
}
