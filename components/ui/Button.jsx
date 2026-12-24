import Link from 'next/link';
import { faCircleNotch } from '@fortawesome/free-solid-svg-icons';
import Icon from './Icon';
import { cn } from '@/utils/cn';

const VARIANTS = {
  primary: 'bg-gold text-obsidian shadow-gold hover:bg-gold-soft active:scale-[0.98]',
  dark: 'bg-emeralddeep text-ivory shadow-soft hover:bg-forest-600 active:scale-[0.98]',
  secondary: 'border border-line bg-charcoal text-cream hover:border-gold/40 hover:text-gold active:scale-[0.98]',
  outline: 'border border-line bg-graphite text-ivory hover:border-gold/50 hover:text-gold',
  ghost: 'text-cream hover:bg-charcoal hover:text-ivory',
  white: 'bg-ivory text-obsidian shadow-soft hover:bg-cream',
  danger: 'bg-mutedred text-obsidian hover:bg-[#B23A2E] active:scale-[0.98]',
  dangerSoft: 'border border-mutedred/40 bg-[#FBEAE7] text-[#B23A2E] hover:bg-[#FBEAE7]',
};

const SIZES = {
  sm: 'h-10 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[15px]',
  icon: 'h-10 w-10',
  iconSm: 'h-8 w-8',
};

export default function Button({
  href,
  variant = 'primary',
  size = 'md',
  className,
  loading = false,
  disabled = false,
  children,
  type = 'button',
  ...props
}) {
  const classes = cn('btn', VARIANTS[variant] || VARIANTS.primary, SIZES[size] || SIZES.md, className);

  if (href && !disabled && !loading) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled || loading} {...props}>
      {loading ? <Icon icon={faCircleNotch} className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}
