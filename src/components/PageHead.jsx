import Print from './Print';

/** An inside page's opening: its name on the paper, one print off the edge. `tall` shows the whole print. */
export default function PageHead({ title, children, print, tall = false }) {
  return (
    <header className={tall ? 'head head--tall' : 'head'}>
      <div className="head__text">
        <h1 className="head__title">{title}</h1>
        {children}
      </div>
      <Print id={print} className="head__print" lens />
    </header>
  );
}
