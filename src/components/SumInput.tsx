import { useRef } from 'react';
import { formatINR, parseSum } from '../lib/money';

/** An amount box that also adds up: 20+50. The + is a button because iPhone's number pad doesn't have one. */
export default function SumInput({ value, onChange, label, placeholder = '0' }: { value: string; onChange: (v: string) => void; label: string; placeholder?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const sum = value.includes('+') ? parseSum(value) : null;
  return (
    <span className="sum-input">
      <span className="sum-box">
        <span className="money-input mini">
          <input ref={input} className="input" inputMode="decimal" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} autoComplete="off" />
        </span>
        <button
          type="button"
          aria-label={`Add another amount to ${label}`}
          disabled={!/\d\s*$/.test(value)}
          // Keeps the keyboard up: the box never loses focus.
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onChange(value.trim() + '+');
            input.current?.focus();
          }}
        >
          +
        </button>
      </span>
      {sum !== null && <small className="num">= {formatINR(sum)}</small>}
    </span>
  );
}
