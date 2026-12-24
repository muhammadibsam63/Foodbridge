import { Inter, Manrope } from 'next/font/google';
import '@fortawesome/fontawesome-svg-core/styles.css';
import './globals.css';
import Script from 'next/script';
import { ToastProvider } from '@/components/ui/Toast';
import ServiceWorkerRegister from '@/components/pwa/ServiceWorkerRegister';
import DemoBanner from '@/components/demo/DemoBanner';
import CustomCursor from '@/components/anim/CustomCursor';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
  weight: ['600', '700', '800'],
});

export const metadata = {
  title: {
    default: 'FoodBridge — Rescue Food. Reduce Waste. Feed Hope.',
    template: '%s · FoodBridge',
  },
  description:
    'FoodBridge connects surplus food from donors with verified welfare organizations across Karachi. Rescue food, reduce waste and feed hope.',
  manifest: '/manifest.webmanifest',
  applicationName: 'FoodBridge',
  appleWebApp: {
    capable: true,
    title: 'FoodBridge',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/favicon.svg'],
  },
  openGraph: {
    title: 'FoodBridge — Rescue Food. Reduce Waste. Feed Hope.',
    description: 'AI-powered food donation and welfare management platform for Karachi.',
    type: 'website',
  },
};

export const viewport = {
  themeColor: '#111210',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const IOS_SPLASH = [
  ['/icons/splash-1290x2796.png', '(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)'],
  ['/icons/splash-1179x2556.png', '(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)'],
  ['/icons/splash-1170x2532.png', '(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)'],
  ['/icons/splash-1125x2436.png', '(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3)'],
  ['/icons/splash-828x1792.png', '(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2)'],
  ['/icons/splash-750x1334.png', '(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)'],
  ['/icons/splash-2048x2732.png', '(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2)'],
  ['/icons/splash-1668x2388.png', '(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2)'],
  ['/icons/splash-1536x2048.png', '(device-width: 768px) and (device-height: 1024px) and (-webkit-device-pixel-ratio: 2)'],
];

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable}`}>
      <body>
        {IOS_SPLASH.map(([href, media]) => (
          <link key={href} rel="apple-touch-startup-image" href={href} media={media} />
        ))}
        <Script id="fb-install-capture" strategy="beforeInteractive">
          {`window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__fbInstallPrompt = e; });`}
        </Script>
        <ServiceWorkerRegister />
        {/* Demo bar: renders only when NEXT_PUBLIC_DEMO_MODE=true, in normal
            flow above every layout (public, auth and dashboards). */}
        <DemoBanner />
        <CustomCursor />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
