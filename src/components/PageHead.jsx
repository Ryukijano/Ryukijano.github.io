import Print from './Print';

/** An inside page's opening: one print across the page, its name on the paper below. */
export default function PageHead({ title, children, print }) {
  return (
    <header className="head">
      <Print id={print} className="opening" lens lit="foot" />
      <div className="head__text">
        <h1 className="head__title">{title}</h1>
        <div>{children}</div>
      </div>
    </header>
  );
}
