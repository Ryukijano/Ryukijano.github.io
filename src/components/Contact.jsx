import { ACADEMIC_PROFILES, INVITATION } from '../data/bio';

const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

/** The end of any sentence that says how to write to me. */
export const Reach = () => (
  <>
    <a href={`mailto:${ACADEMIC_PROFILES.email}`}>by email</a>, or on <Out href={ACADEMIC_PROFILES.linkedin}>LinkedIn</Out> or{' '}
    <Out href={ACADEMIC_PROFILES.x}>X</Out>
  </>
);

/** How to reach the author, the same wherever it is asked. */
export default function Contact() {
  return (
    <p className="band__lede">
      {INVITATION} <Reach />.
    </p>
  );
}
