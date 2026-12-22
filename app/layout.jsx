import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import '@fortawesome/fontawesome-svg-core/styles.css';
import './globals.css';
import { ToastProvider } from '@/components/ui/Toast';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
  weight: ['500', '600', '700', '800'],
});

export const metadata = {
  title: {
    default: 'FoodBridge — Rescue Food. Reduce Waste. Feed Hope.',
    template: '%s · FoodBridge',
  },
  description:
    'FoodBridge connects surplus food from donors with verified welfare organizations across Karachi. Rescue food, reduce waste and feed hope.',
  icons: { icon: '/favicon.svg' },
  openGraph: {
    title: 'FoodBridge — Rescue Food. Reduce Waste. Feed Hope.',
    description: 'AI-powered food donation and welfare management platform for Karachi.',
    type: 'website',
  },
};

export const viewport = {
  themeColor: '#075C42',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
