import { useEffect, useRef } from 'react';
import Link from '../lib/Link';
import { putOut, useOut } from '../lib/mind';
import { useMotion } from '../lib/motion';

/** The cat that lives on the pages, in src/cat. It is there for whoever has the script, unless they have put it out. */
export default function Cat({ path }) {
  const out = useOut(true) || /surg/.test(path);
  const host = useRef(null);
  const cat = useRef(null);
  const moves = useMotion();
  const active = useRef(moves);

  useEffect(() => {
    active.current = moves;
    cat.current?.run(moves);
  }, [moves, path]);

  useEffect(() => {
    if (out) return undefined;
    let gone = false;
    import('../cat/cat').then(({ createCat }) => {
      if (gone) return;
      cat.current = createCat(host.current);
      cat.current.run(active.current);
    });
    return () => {
      gone = true;
      cat.current?.destroy();
      cat.current = null;
    };
  }, [out]);

  if (out) return null;
  return (
    <div className="cat" ref={host}>
      <canvas aria-hidden="true" />
      <canvas aria-hidden="true" />
      <button type="button" aria-label="The cat. The arrow keys move it, Enter opens what it stands on, and Escape lets it go." hidden />
      <p hidden>
        <span />
        <Link href="/playground#cat">Mislead the cat</Link>
        <button type="button" onClick={() => putOut(true)}>Put it out</button>
      </p>
    </div>
  );
}
