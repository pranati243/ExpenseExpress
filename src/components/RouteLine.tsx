import { placeCode } from '../lib/calc';
import type { TravelMode } from '../db';
import { TravelIcon } from './icons';

export default function RouteLine({ from, to, mode }: { from: string; to: string; mode?: TravelMode }) {
  return (
    <>
      <div className="route">
        <span className="route-code">{placeCode(from || 'Home')}</span>
        <span className="route-line">
          <TravelIcon mode={mode} size={18} />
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
