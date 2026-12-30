import { useLayoutEffect, useRef } from "react";
import { STOCKS } from "../../src/kinetic/sheet.js";
import { Sheet, sheetFor, Stock } from "./kinetic";

/** A clean sheet of either stock. */
export type Lay = (stock: Stock) => Sheet;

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
    paint((stock) => {
      ctx.fillStyle = STOCKS[stock].paper;
      ctx.fillRect(0, 0, width, height);
      return sheetFor(ctx, stock);
    });
  });
  return <canvas ref={ref} width={width} height={height} />;
};
