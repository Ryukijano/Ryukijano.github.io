import Plate from './Plate';

/** The childhood photograph and the Kanagawa plate, which belong together. */
export default function Story({ children }) {
  return (
    <div className="story">
      <Plate />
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
