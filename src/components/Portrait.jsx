/** The childhood photograph, beside the short story and at the head of the long one. */
export default function Portrait() {
  return (
    <img
      className="story__photo"
      src="/assets/images/portrait.webp"
      alt="Gyanateet as a child, at a beige desktop computer"
      width={256}
      height={256}
      loading="lazy"
      decoding="async"
    />
  );
}
