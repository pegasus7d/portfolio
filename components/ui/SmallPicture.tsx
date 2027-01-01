import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"img">, "width" | "height"> & {
  src: string;
  /** What is on it, for someone who cannot see it. Empty when the words beside it already say so. */
  alt: string;
  /** The real size of the file, or its shape: the browser keeps this room free */
  width: number;
  height: number;
};

/** A logo or a small picture from our own public folder. It waits until the reader comes near, unless it is told not to. */
export default function SmallPicture({ alt, loading = "lazy", ...rest }: Props) {
  // eslint-disable-next-line @next/next/no-img-element -- our own small files, already in their right size: next/image would add code to every page and make nothing smaller
  return <img alt={alt} loading={loading} {...rest} />;
}
