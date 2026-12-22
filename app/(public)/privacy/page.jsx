import PageHero from '@/components/public/PageHero';

export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy Policy" description="How FoodBridge handles your data." image="/images/impact.jpg" imageAlt="Community" />
      <section className="section bg-canvas">
        <div className="container-x max-w-3xl space-y-4 text-[15px] leading-relaxed text-muted">
          <p>FoodBridge collects only the information needed to connect surplus food with verified welfare organizations. We do not sell personal data.</p>
          <p>Contact muhammadibsam63@gmail.com for privacy questions.</p>
        </div>
      </section>
    </>
  );
}
