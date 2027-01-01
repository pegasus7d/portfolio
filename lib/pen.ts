/** A square to draw on that is not on the page, for pictures made in code. Without one the 3D world cannot be built, so it stops here. */
export function penFor(size: number) {
  const canvas = document.createElement("canvas"),
    pen = canvas.getContext("2d");
  canvas.width = canvas.height = size;
  if (!pen) throw new Error("This browser gives no 2D canvas to draw on");
  return { canvas, pen };
}
