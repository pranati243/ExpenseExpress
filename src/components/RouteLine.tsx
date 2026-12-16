import { placeCode } from '../lib/calc';
import { PlaneIcon } from './icons';

export default function RouteLine({ from, to }: { from: string; to: string }) {
  return (
    <>
      <div className="route">
        <span className="route-code">{placeCode(from)}</span>
        <span className="route-line">
          <PlaneIcon size={18} />
        </span>
        <span className="route-code">{placeCode(to)}</span>
      </div>
      <div className="route-places">
        <span>{from || 'Home'}</span>
        <span>{to}</span>
      </div>
    </>
  );
}
