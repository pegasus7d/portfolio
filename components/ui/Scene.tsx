import type { ReactNode } from "react";
import Still from "./Still";
import type { Picture } from "./Still";
import "./scene.css";

interface Props {
  picture: Picture;
  /** Places on the picture for the lights, as CSS variables */
  places?: Record<`--${string}`, string>;
  /** Lights that lie on the picture. Their places are shares of it, so they stay where they belong. */
  children: ReactNode;
}

/** The first screen of a page, filled with one still picture of our world. The words of the page lie on it: give their part the class `sn-words`. */
export default function Scene({ picture, places, children }: Props) {
  return (
    <div className="sn-scene">
      <div className="sn-frame" style={places}>
        <Still {...picture} width={1440} height={900} />
        {children}
      </div>
    </div>
  );
}
