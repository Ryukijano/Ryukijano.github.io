import { useEffect, useRef, useState } from 'react';
import { Stills, Wall } from '../components/Drawing';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import Transport from '../components/Transport';
import { DRAWINGS } from '../data/drawings';
import { allProjects, projectFigures } from '../data/portfolio';
import { watching } from '../kinetic/pace';
import Link from '../lib/Link';
import { useDrawing } from '../lib/useDrawing';
import NotFoundPage from './NotFoundPage';

const [FIRST] = Object.keys(DRAWINGS);
const FIGURE = 'Figure';
/** The width and height of each sheet, as in `src/kinetic/plate.js`. */
const SHEETS = { [FIGURE]: 8 / 5, '16:9': 16 / 9, '1:1': 1, '4:5': 4 / 5, '9:16': 9 / 16 };
const SOURCE = 'https://github.com/Ryukijano/ryukijano.github.io/tree/main/src/kinetic';

/** What was last set on the bench, kept while the reader goes from one to the next. */
const kept = { sheet: FIGURE, paper: null };

function Choice({ label, options, value, onChoose }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <div role="group" aria-label={label}>
          {options.map((option) => (
            <button key={option} type="button" aria-pressed={option === value} onClick={() => onChoose(option)}>
              {option}
            </button>
          ))}
        </div>
      </dd>
    </div>
  );
}

function Bench({ id }) {
  const words = DRAWINGS[id];
  const home = allProjects().find((project) => projectFigures(project).some(({ scene }) => scene === id));
  const [sheet, setSheet] = useState(kept.sheet);
  const [paper, setPaper] = useState(kept.paper);
  const { box, player, scene, stock, controls } = useDrawing(id, { paper });
  // The printed sheet on the bench. Nothing is handed over until it is the one asked for.
  const [laid, setLaid] = useState(null);
  const ready = scene && (sheet === FIGURE || sheet === laid);

  useEffect(() => {
    Object.assign(kept, { sheet, paper });
  }, [sheet, paper]);

  // A printed sheet has the caption round the figure, so it is drawn even when
  // nothing is moving: there is no still of it.
  useEffect(() => {
    if (!scene) return undefined;
    if (sheet === FIGURE) {
      // The still is this sheet already, unless another has been on the bench.
      if (player.current?.moment.paint) player.current.set({ size: undefined, paint: undefined });
      return undefined;
    }
    let gone = false;
    import('../kinetic/plate').then(({ FORMATS, printPlate }) => {
      const address = `ryukijano.github.io/studio/${id}`;
      const paint = (s, moment) => printPlate(s, moment, { format: sheet, words, address });
      if (gone) return;
      player.current?.set({ size: FORMATS[sheet].size, paint });
      setLaid(sheet);
    });
    return () => {
      gone = true;
    };
  }, [scene, sheet, id, words, player]);

  const [filming, setFilming] = useState(null);
  const cut = useRef(null);
  useEffect(() => () => cut.current?.abort(), []);

  async function take(what) {
    const file = await import('../kinetic/take');
    const { moment } = player.current;
    const name = [id, sheet === FIGURE ? null : sheet.replace(':', 'x'), stock].filter(Boolean).join('-');
    if (what !== 'film') return file[what === 'png' ? 'takePng' : 'takeSvg'](moment, name);
    if (!file.filmKind()) return setFilming('This browser cannot make films.');
    controls.onPlay(false);
    cut.current = new AbortController();
    setFilming(0);
    await file.takeFilm(moment, name, { signal: cut.current.signal, onTime: (t) => player.current?.set({ t }) });
    return setFilming(null);
  }

  return (
    <section className="bench" aria-label={words.name}>
      <div className="bench__table">
        <div className="bench__sheet" style={{ '--ratio': SHEETS[sheet] }} data-paper={paper ?? undefined}>
          <div ref={box} className="drawing" data-drawing={id}>
            <Stills id={id} alt={words.alt} />
          </div>
        </div>
      </div>
      <div className="bench__run" data-printed={sheet !== FIGURE}>
        <Transport {...controls} name={words.name} turns={words.turns} />
      </div>
      <div className="bench__words">
        <h2>{words.name}</h2>
        <p>{words.caption}</p>
        <p className="plate__scope">
          <em>{words.scope}</em>
        </p>
        <dl className="bench__record">
          {home ? (
            <div>
              <dt>From</dt>
              <dd>
                <Link href={`/work/${home.slug}`}>{home.title}</Link>
              </dd>
            </div>
          ) : null}
          <Choice label="Sheet" options={Object.keys(SHEETS)} value={sheet} onChoose={setSheet} />
          <Choice
            label="Paper"
            options={['Light', 'Dark']}
            value={stock === 'dark' ? 'Dark' : 'Light'}
            onChoose={(next) => setPaper(next.toLowerCase())}
          />
          <div>
            <dt>Take</dt>
            <dd>
              <div role="group" aria-label="Take">
                <button type="button" disabled={!ready} onClick={() => take('png')}>
                  PNG
                </button>
                <button type="button" disabled={!ready} onClick={() => take('svg')}>
                  SVG
                </button>
                {filming === 0 ? (
                  <button type="button" onClick={() => cut.current.abort()}>
                    Stop filming
                  </button>
                ) : (
                  <button type="button" disabled={!ready} onClick={() => take('film')}>
                    Film{scene ? `, ${Math.round(watching(scene))} s` : ''}
                  </button>
                )}
                <span role="status">{typeof filming === 'string' ? filming : null}</span>
              </div>
            </dd>
          </div>
          <div>
            <dt>Program</dt>
            <dd>
              <a href={`${SOURCE}/scenes/${id}.js`} target="_blank" rel="noopener noreferrer">
                {id}.js
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export default function StudioPage({ id = FIRST }) {
  if (!Object.hasOwn(DRAWINGS, id)) return <NotFoundPage />;
  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route">
        <header className="studio__head">
          <h1 className="head__title">Kinetic Studio</h1>
          <p>
            Thirty-one drawings, and the bench they were made on. Each is a small program that can draw any moment of itself,
            so you can stop it, turn it, and take a frame or a film away with its caption attached.
          </p>
        </header>
        <Bench key={id} id={id} />
        <section className="band" aria-labelledby="wall">
          <div className="band__head">
            <h2 id="wall">On the wall</h2>
            <a href={`${SOURCE}/README.md`} target="_blank" rel="noopener noreferrer">
              How one is written
            </a>
          </div>
          <p className="band__lede for-pointers">
            Run the pointer across one and it draws itself, from its first moment at the left edge to its last at the
            right.
          </p>
          <Wall current={id} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
