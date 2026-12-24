import Print from './Print';

/** An inside page's opening: its name on the paper, one print off the edge. */
export default function PageHead({ title, children, print }) {
  return (
    <header className="head">
      <div className="head__text">
        <h1 className="head__title">{title}</h1>
        {children}
      </div>
      <Print id={print} className="head__print" lens />
    </header>
  );
}
