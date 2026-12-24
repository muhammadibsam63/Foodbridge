'use client';

import { useEffect, useState } from 'react';
import { faClock } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { cn } from '@/utils/cn';

/*
 * Live pickup-deadline countdown chip. Renders nothing without a valid date,
 * so it is safe on records that predate expiry fields. Ticks once a minute —
 * cheap, and never blocks first paint.
 */
export default function ExpiryChip({ endsAt, label = 'Pickup ends', className }) {
  const [now, setNow] = useState(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const end = endsAt ? new Date(endsAt).getTime() : NaN;
  if (!Number.isFinite(end)) return null;

  // Before mount, show a neutral label so server/client markup match.
  if (now === null) {
    return (
      <span className={cn('badge border-line bg-charcoal text-cream/80', className)}>
        <Icon icon={faClock} className="h-3 w-3" aria-hidden="true" />
        {label} soon
      </span>
    );
  }

  const diffMs = end - now;
  const mins = Math.round(diffMs / 60000);
  let text;
  let tone;
  if (diffMs <= 0) {
    text = 'Pickup window ended';
    tone = 'border-mutedred/40 bg-[#3A2622] text-[#D89A91]';
  } else if (mins < 60) {
    text = `${label} in ${Math.max(mins, 1)} min`;
    tone = 'border-mutedred/40 bg-[#3A2622] text-[#D89A91]';
  } else if (mins < 360) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    text = `${label} in ${h}h${m ? ` ${m}m` : ''}`;
    tone = 'border-amberbrand/40 bg-[#332B1C] text-[#D9B878]';
  } else if (mins < 1440) {
    text = `${label} in ${Math.round(mins / 60)}h`;
    tone = 'border-emeralddeep/50 bg-[#223128] text-[#9DBFA9]';
  } else {
    text = `${label} in ${Math.round(mins / 1440)}d`;
    tone = 'border-line bg-charcoal text-cream/80';
  }

  return (
    <span className={cn('badge num', tone, className)} role="status" aria-label={text}>
      <Icon icon={faClock} className="h-3 w-3" aria-hidden="true" />
      {text}
    </span>
  );
}
