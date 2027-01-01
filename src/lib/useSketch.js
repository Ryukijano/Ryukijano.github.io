import { useEffect, useRef, useState } from 'react';

/**
 * A canvas and the program that draws on it, fetched when the canvas is there. `load`
 * resolves to a function of the canvas, `report`, and what `wanted` holds by then, since
 * a reader may have used the controls already. It belongs outside the component.
 * It runs while `running` and in view. `run` also hears whether it may move at all,
 * for a program that stands finished when it may not.
 */
export function useSketch(load, running, report, wanted) {
  const canvas = useRef(null);
  const sketch = useRef(null);
  const active = useRef(running);
  const inView = useRef(false);

  useEffect(() => {
    active.current = running;
    sketch.current?.run(running && inView.current, running);
  }, [running]);

  useEffect(() => {
    let gone = false;
    let observer;
    load().then((make) => {
      if (gone) return;
      const made = make(canvas.current, report, wanted?.current);
      sketch.current = made;
      made.run(false, active.current);
      observer = new IntersectionObserver(([entry]) => {
        inView.current = entry.isIntersecting;
        made.run(active.current && inView.current, active.current);
      });
      observer.observe(canvas.current);
    });
    return () => {
      gone = true;
      observer?.disconnect();
      sketch.current?.destroy();
      sketch.current = null;
    };
  }, [load, report, wanted]);

  return [canvas, sketch];
}

/** For a line that is there before the reader is. It is read aloud as it changes only once they have come to the toy. */
export function useLive() {
  const [role, setRole] = useState();
  const wake = () => setRole('status');
  return [role, { onFocus: wake, onPointerDown: wake }];
}
