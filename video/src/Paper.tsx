import { useLayoutEffect, useRef } from "react";
import { STOCKS } from "../../src/kinetic/sheet.js";
import { Sheet, sheetFor, Stock } from "./kinetic";

/** A clean sheet of either stock, or, with `over`, a pen on what is there. */
export type Lay = (stock: Stock, over?: boolean) => Sheet;

/** One sheet of paper the size of the frame, and what is drawn on it. */
export const Paper: React.FC<{
  readonly width: number;
  readonly height: number;
  readonly paint: (lay: Lay) => void;
}> = ({ width, height, paint }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d", { alpha: false });
    if (!ctx) return;
    ctx.globalAlpha = 1;
    paint((stock, over) => {
      if (!over) {
        ctx.fillStyle = STOCKS[stock].paper;
        ctx.fillRect(0, 0, width, height);
      }
      return sheetFor(ctx, stock);
    });
  });
  return <canvas ref={ref} width={width} height={height} />;
};
