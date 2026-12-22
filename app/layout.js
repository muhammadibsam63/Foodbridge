import './globals.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import {ToastProvider} from '@/components/ui/index.jsx';
import ChatWidget from '@/components/ai/ChatWidget.jsx';
export const metadata={title:{default:'FOODBRIDGE — Rescue Food. Reduce Waste. Feed Hope.',template:'%s · FOODBRIDGE'},description:'FoodBridge connects surplus food in Karachi with verified welfare organizations. Donate food, request food, and verify pickups safely.'};
export default function RootLayout({children}){
 return <html lang="en"><body><ToastProvider>{children}<ChatWidget/></ToastProvider></body></html>;
}
