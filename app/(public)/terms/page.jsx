import PageHero from '@/components/public/PageHero';

export const metadata = { title: 'Terms & Conditions' };

export default function TermsPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms & Conditions" description="Rules for using FoodBridge." image="/images/impact.jpg" imageAlt="Community" />
      <section className="section bg-canvas">
        <div className="container-x max-w-3xl space-y-4 text-[15px] leading-relaxed text-muted">
          <p>FoodBridge is a coordination platform. Donors declare food details and receiving organizations inspect food before use. FoodBridge does not certify food as safe.</p>
          <p>Contact muhammadibsam63@gmail.com for questions.</p>
        </div>
      </section>
    </>
  );
}
