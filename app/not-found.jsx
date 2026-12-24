import { faCompass } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Logo from '@/components/ui/Logo';
import Button from '@/components/ui/Button';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-5 py-16 text-center">
      <Logo />
      <span className="mt-10 flex h-16 w-16 items-center justify-center rounded-3xl bg-mint text-softemerald">
        <Icon icon={faCompass} className="h-8 w-8" />
      </span>
      <p className="mt-6 font-display text-6xl font-extrabold tracking-tight text-softemerald">404</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold text-ink sm:text-3xl">This page took a different route</h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-[15px]">
        The page you were looking for does not exist or has moved. Good food still needs a destination, so let&apos;s get
        you back on the bridge.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button href="/">Back to home</Button>
        <Button href="/available-food" variant="outline">Browse available food</Button>
      </div>
    </div>
  );
}
