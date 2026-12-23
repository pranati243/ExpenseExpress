import { Overlay } from './Shell';

/** The hopping coin from the opening screen. Its movement is styled in index.html. */
function LoadingCoin({ text }: { text: string }) {
  return (
    <div className="coin-load" role="status" aria-label={text}>
      <div className="hop">
        <div className="squash">
          <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
            <circle cx="42" cy="42" r="40" fill="#f0a90c" />
            <circle cx="42" cy="42" r="36" fill="#ffc928" />
            <circle cx="42" cy="42" r="30" fill="none" stroke="#141413" strokeOpacity=".35" strokeWidth="2" strokeDasharray="2.5 4" />
            <path d="M18 32a27 27 0 0 1 15-15" fill="none" stroke="#fff2c4" strokeWidth="4" strokeLinecap="round" />
            <g className="eyes" fill="#141413">
              <circle cx="32" cy="40" r="4" />
              <circle cx="52" cy="40" r="4" />
              <circle cx="33.4" cy="38.6" r="1.3" fill="#fff" />
              <circle cx="53.4" cy="38.6" r="1.3" fill="#fff" />
            </g>
            <path d="M35.500 49q6.500 7 13 0" fill="none" stroke="#141413" strokeWidth="3" strokeLinecap="round" />
            <circle cx="25.5" cy="48" r="4" fill="#ff8f6b" fillOpacity=".6" />
            <circle cx="58.5" cy="48" r="4" fill="#ff8f6b" fillOpacity=".6" />
          </svg>
        </div>
      </div>
      <div className="shadow" />
      <div>{text}</div>
    </div>
  );
}

/** Stands in for a screen while its data is read. Stays invisible unless that takes a noticeable moment. */
export function PageLoading() {
  return (
    <div className="app page-loading">
      <LoadingCoin text="Counting your coins…" />
    </div>
  );
}

/** Covers the screen during a longer job, so nothing gets tapped halfway through. */
export function BusyCoin({ text }: { text: string }) {
  return (
    <Overlay>
      <div className="busy-coin">
        <LoadingCoin text={text} />
      </div>
    </Overlay>
  );
}
