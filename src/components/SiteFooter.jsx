import { CV_URL } from '../data/portfolio';
import { ACADEMIC_PROFILES } from '../data/bio';
import { putOut, useOut } from '../lib/mind';
import { setMotion, useMotion } from '../lib/motion';

const LINKS = [
  { href: ACADEMIC_PROFILES.github, label: 'GitHub' },
  { href: ACADEMIC_PROFILES.googleScholar, label: 'Google Scholar' },
  { href: ACADEMIC_PROFILES.orcid, label: 'ORCID' },
  { href: ACADEMIC_PROFILES.huggingface, label: 'Hugging Face' },
  { href: ACADEMIC_PROFILES.linkedin, label: 'LinkedIn' },
  { href: ACADEMIC_PROFILES.x, label: 'X' },
];

/**
 * The cat's picture is half cobalt wall and half black ledge, so the footer
 * carries both colours to the edges of the window and the cat sleeps on it.
 */
export default function SiteFooter() {
  const playing = useMotion();
  const out = useOut(false);
  return (
    <footer className="ledge">
      <div className="ledge__cat" data-loop-src="/assets/prints/cat-loop.webp">
        <img
          src="/assets/prints/cat-still.webp"
          alt="A pale cat asleep along a ledge, legs and tail hanging down."
          width={180}
          height={360}
          loading="lazy"
          decoding="async"
        />
        {playing ? (
          <img src="/assets/prints/cat-loop.webp" alt="" width={180} height={360} loading="lazy" decoding="async" />
        ) : null}
      </div>
      <div className="ledge__text">
        <nav aria-label="Profiles elsewhere">
          {LINKS.map((item) => (
            <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer">
              {item.label}
            </a>
          ))}
          <a href={CV_URL}>CV</a>
        </nav>
        <button type="button" onClick={() => setMotion(!playing)}>
          {playing ? 'Pause the pictures' : 'Play the pictures'}
        </button>
        <button type="button" onClick={() => putOut(!out)}>
          {out ? 'Let the cat in' : 'Put the cat out'}
        </button>
      </div>
    </footer>
  );
}
