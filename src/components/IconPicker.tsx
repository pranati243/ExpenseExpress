import { useState } from 'react';
import { GENERAL_ICONS, TRANSPORT_ICONS, type IconName } from '../lib/categories';
import { ICON_LABEL } from '../lib/iconLabels';
import { CategoryIcon } from './icons';

const LABELS: Partial<Record<IconName, string>> = ICON_LABEL;

/** Icon grid. One set shows straight away; the other is a tap away. */
export default function IconPicker({
  value,
  onChange,
  transportFirst = false,
  original,
}: {
  value: IconName;
  onChange: (icon: IconName) => void;
  transportFirst?: boolean;
  /** An icon that isn't in either set, like a built-in category's own, so it can be kept. */
  original?: { icon: IconName; label: string };
}) {
  const general: readonly IconName[] = GENERAL_ICONS;
  const transport: readonly IconName[] = TRANSPORT_ICONS;
  const [first, second] = transportFirst ? [transport, general] : [general, transport];
  // Start open when the icon in use is in the second set, so you can see what's picked.
  const [more, setMore] = useState(second.includes(value));
  const extra = original && !general.includes(original.icon) && !transport.includes(original.icon) ? [original.icon] : [];

  const pick = (name: IconName) => (
    <button
      type="button"
      key={name}
      role="radio"
      aria-checked={value === name}
      aria-label={LABELS[name] ?? `${original?.label} icon`}
      className="icon-pick"
      onClick={() => onChange(name)}
    >
      <CategoryIcon icon={name} size={20} />
    </button>
  );

  return (
    <div role="radiogroup" aria-label="Icon">
      <div className="icon-picks">{[...extra, ...first].map(pick)}</div>
      <button type="button" className="icon-more" aria-expanded={more} onClick={() => setMore((m) => !m)}>
        {more ? 'Hide' : 'Show'} {transportFirst ? 'everyday' : 'travel'} icons
      </button>
      {more && <div className="icon-picks">{second.map(pick)}</div>}
    </div>
  );
}
