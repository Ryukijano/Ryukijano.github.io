/**
 * Cropping a print. The still is placed by CSS and the canvas over it by the
 * shader, so both take the crop from here: if they disagreed, the picture would
 * jump when the canvas arrives.
 */

/** The print's vertical focus as the share that object-position expects. */
export const cropShare = (focus) => Math.min(1, Math.max(0, (focus - 0.3) / 0.4));

/** The same crop as object-fit: cover, as scale and offset in the picture. */
export function crop({ w, h, focus }, width, height) {
  const scale = Math.max(width / w, height / h);
  const sx = width / (w * scale);
  const sy = height / (h * scale);
  return [sx, sy, (1 - sx) / 2, (1 - sy) * cropShare(focus)];
}
