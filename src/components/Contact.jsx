import { ACADEMIC_PROFILES, INVITATION } from '../data/bio';

const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

/** How to reach the author, the same wherever it is asked. */
export default function Contact() {
  return (
    <p className="band__lede">
      {INVITATION} <Out href={ACADEMIC_PROFILES.linkedin}>LinkedIn</Out> or <Out href={ACADEMIC_PROFILES.x}>X</Out>.
    </p>
  );
}
