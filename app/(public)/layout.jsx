import PublicNavbar from '@/components/layout/PublicNavbar';
import PublicFooter from '@/components/layout/PublicFooter';
import AiAssistant from '@/components/layout/AiAssistant';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }) {
  const settings = await getSettings();
  return (
    <div id="top" className="flex min-h-screen flex-col bg-canvas [overflow-x:clip]">
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      <PublicFooter settings={settings} />
      <AiAssistant />
    </div>
  );
}
