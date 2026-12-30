import Plate from './Plate';
import Portrait from './Portrait';

/** The childhood photograph and the Kanagawa plate, which belong together. */
export default function Story({ children }) {
  return (
    <div className="story">
      <div className="story__text">
        <Portrait />
        {children}
      </div>
      <Plate />
    </div>
  );
}
