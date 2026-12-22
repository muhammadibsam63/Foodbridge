'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { config } from '@fortawesome/fontawesome-svg-core';

config.autoAddCss = false;

// Single icon entry point for the whole app (Font Awesome).
// Usage: <Icon icon={faHouse} className="h-4 w-4" />
export default function Icon({ icon, className = 'h-4 w-4', ...props }) {
  if (!icon) return null;
  return <FontAwesomeIcon icon={icon} className={className} aria-hidden="true" {...props} />;
}

// Renders either a Font Awesome icon definition or a legacy component.
export function AnyIcon({ icon, className = 'h-5 w-5' }) {
  if (!icon) return null;
  if (typeof icon === 'object' && icon.iconName) return <Icon icon={icon} className={className} />;
  const Cmp = icon;
  return <Cmp className={className} aria-hidden="true" />;
}
