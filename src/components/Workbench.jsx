import { useEffect, useRef, useState } from 'react';
import { EXAMPLE } from '../data/tools';
import source from '../kinetic/scenes/sunrise.js?raw';
import { useDrawing } from '../lib/useDrawing';
import { Stills } from './Drawing';
import Transport from './Transport';

/** The body of `draw`, as it reads on its own. */
const ORIGINAL = source.match(/\n {2}draw\(s, t\) \{\n([^]*?)\n {2}\},\n/)[1].replace(/^ {4}/gm, '');
/** How long after the last key, in milliseconds, the drawing is made again. */
const PAUSE = 200;

/**
 * A drawing beside the whole of its program, for the reader to rewrite. What
 * they type is run in their own page and goes nowhere else. While it does not
 * run, the last version that did stays on the sheet.
 */
export default function Workbench() {
  const { box, player, scene, controls } = useDrawing(EXAMPLE.scene);
  const [text, setText] = useState(ORIGINAL);
  const [fault, setFault] = useState(null);
  const edited = useRef(false);

  useEffect(() => {
    if (!scene || !edited.current) return undefined;
    const wait = setTimeout(async () => {
      const { compile } = await import('../kinetic/rewrite');
      const { draw, error } = compile(text, scene, setFault);
      setFault(error);
      if (draw) player.current?.set({ scene: { ...scene, draw } });
    }, PAUSE);
    return () => clearTimeout(wait);
  }, [text, scene, player]);

  const write = (next) => {
    edited.current = true;
    setText(next);
  };

  return (
    <div className="workbench">
      <div className="workbench__code">
        <label htmlFor="program">The program of {EXAMPLE.name}</label>
        <textarea
          id="program"
          value={text}
          rows={ORIGINAL.split('\n').length}
          spellCheck="false"
          autoCapitalize="off"
          autoCorrect="off"
          aria-describedby="fault"
          onChange={(event) => write(event.target.value)}
        />
        <p id="fault" role="status">
          {fault ?? (text === ORIGINAL ? 'Change anything. It runs in this page and is sent nowhere.' : 'Running your version.')}
        </p>
        <button type="button" disabled={text === ORIGINAL} onClick={() => write(ORIGINAL)}>
          Put it back
        </button>
      </div>
      <div className="workbench__sheet">
        <div ref={box} className="drawing" data-drawing={EXAMPLE.scene}>
          <Stills id={EXAMPLE.scene} alt={EXAMPLE.alt} />
        </div>
        <Transport {...controls} name={EXAMPLE.name} />
      </div>
    </div>
  );
}
