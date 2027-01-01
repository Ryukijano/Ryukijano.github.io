import { useRef } from 'react';

/** Pixels a finger goes sideways before it means the canvas and not the page. */
const SLACK = 6;

/**
 * Dragging on a canvas that a thumb also scrolls past. A mouse takes hold at once. A
 * finger has to go sideways first, or tap. The canvas has `touch-action: pan-y`, so
 * one that goes up or down scrolls. Each is told where it is, as shares of the canvas.
 */
export function useDrag({ start, move, end }) {
  const held = useRef(null);
  const at = ({ clientX, clientY, currentTarget }) => {
    const box = currentTarget.getBoundingClientRect();
    return [(clientX - box.left) / box.width, (clientY - box.top) / box.height];
  };
  const take = (event) => {
    held.current.taken = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    start(held.current.at);
  };
  return {
    onPointerDown(event) {
      if (event.button || held.current) return;
      held.current = { id: event.pointerId, at: at(event), x: event.clientX, y: event.clientY };
      if (event.pointerType !== 'touch') take(event);
    },
    onPointerMove(event) {
      const own = held.current;
      if (own?.id !== event.pointerId) return;
      if (!own.taken) {
        const across = Math.abs(event.clientX - own.x);
        if (across < SLACK || across < Math.abs(event.clientY - own.y)) return;
        take(event);
      }
      move(at(event));
    },
    onPointerUp(event) {
      const own = held.current;
      if (own?.id !== event.pointerId) return;
      if (!own.taken) take(event);
      held.current = null;
      end?.();
    },
    onPointerCancel(event) {
      const own = held.current;
      if (own?.id !== event.pointerId) return;
      held.current = null;
      if (own.taken) end?.();
    },
  };
}
