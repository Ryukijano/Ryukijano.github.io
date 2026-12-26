/** The childhood photograph, at the head of the short story and of the long one. It is never altered or animated. */
export default function Portrait() {
  return (
    <figure className="story__photo">
      <img
        src="/assets/images/portrait.webp"
        alt="Gyanateet as a small child, held up to reach the keyboard of a beige desktop computer"
        width={400}
        height={400}
        loading="lazy"
        decoding="async"
      />
      <figcaption className="caption">Me, some time ago.</figcaption>
    </figure>
  );
}
