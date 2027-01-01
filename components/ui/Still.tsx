import { SCREENS } from "@/lib/screens";
import SmallPicture from "./SmallPicture";

interface Props {
  /** In sizes, as for srcset: wide for computers, upright for phones, and one for browsers without AVIF */
  wide: string;
  tall: string;
  old: string;
  /** What it shows, for someone who cannot see it. Empty when it is only the ground for words. */
  seen: string;
  width: number;
  height: number;
}

/** A large still picture of our world at the top of a page, made by scripts/render.mjs. It is the first thing a reader sees, so it does not wait. */
export default function Still({ wide, tall, old, seen, width, height }: Props) {
  return (
    <picture>
      <source media={SCREENS.desktop} type="image/avif" srcSet={wide} sizes="100vw" />
      <source type="image/avif" srcSet={tall} sizes="100vw" />
      <SmallPicture loading="eager" src={old} alt={seen} width={width} height={height} fetchPriority="high" />
    </picture>
  );
}
