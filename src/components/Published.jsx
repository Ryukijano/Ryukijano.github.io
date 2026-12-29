import { PUBLISHED } from '../data/writing';
import { unbroken } from '../lib/unbroken';

/** Articles published elsewhere. Links leave the site, so each says where it goes. */
export default function Published() {
  return (
    <ul role="list" className="texts">
      {PUBLISHED.map((article) => (
        <li key={article.href}>
          <a href={article.href} target="_blank" rel="noopener noreferrer" className="texts__title">
            {unbroken(article.title)}
          </a>
          <p>{article.text}</p>
          <span className="catalog__lane">
            {article.where}, {article.date}
          </span>
        </li>
      ))}
    </ul>
  );
}
