import Link from 'next/link';
import { faCircleNotch } from '@fortawesome/free-solid-svg-icons';
import Icon from './Icon';
import { cn } from '@/utils/cn';

const VARIANTS = {
  primary: 'bg-emerald text-white shadow-soft hover:bg-forest active:scale-[0.98]',
  dark: 'bg-forest text-white shadow-soft hover:bg-forest-800 active:scale-[0.98]',
  secondary: 'bg-mint text-forest hover:bg-emerald-100 active:scale-[0.98]',
  outline: 'border border-line bg-white text-ink hover:border-emerald/40 hover:text-forest',
  ghost: 'text-ink hover:bg-emerald-50',
  white: 'bg-white text-forest shadow-soft hover:bg-mint',
  danger: 'bg-danger text-white hover:bg-[#bf3232] active:scale-[0.98]',
  dangerSoft: 'bg-[#FDECEC] text-[#B42E2E] hover:bg-[#f9dada]',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-[13px]',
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
