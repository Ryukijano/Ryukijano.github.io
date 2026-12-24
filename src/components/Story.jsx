import { PLATE, PLATE_ASPECT } from '../data/plate';

/** The childhood photograph and the Kanagawa plate, which belong together. */
export default function Story({ children }) {
  return (
    <div className="story">
      <figure className="story__plate">
        <picture>
          {PLATE.sources.map((source) => (
            <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={source.sizes} />
          ))}
          <img
            src={PLATE.src}
            alt={PLATE.alt}
            width={PLATE.width}
            height={PLATE.height}
            style={{ aspectRatio: PLATE_ASPECT.join(' / ') }}
            loading="lazy"
            decoding="async"
          />
        </picture>
        <figcaption className="caption">{PLATE.caption}</figcaption>
      </figure>
      <div className="story__text">
        <img
          className="story__photo"
          src="/assets/images/portrait.webp"
          alt="Gyanateet as a child, at a beige desktop computer"
          width={256}
          height={256}
          loading="lazy"
          decoding="async"
        />
        {children}
      </div>
    </div>
  );
}
