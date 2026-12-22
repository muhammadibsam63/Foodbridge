import Link from 'next/link';
import Reveal from '@/components/anim/Reveal';

export const metadata = {
  title: 'Terms of Service',
  description: 'The terms for using FoodBridge as a donor or welfare organization.',
};

const SECTIONS = [
  {
    title: 'Using FoodBridge',
    body: 'FoodBridge is a platform that connects food donors with verified welfare organizations in Karachi. By creating an account you agree to provide accurate information and to use the platform only for lawful food donation and collection.',
  },
  {
    title: 'Donor responsibilities',
    body: 'Donors must describe food honestly, including quantity, preparation time and storage conditions, and must only list food that is safe and suitable for donation within the pickup window. Donations that fall outside FoodBridge food-safety timing rules cannot be published.',
  },
  {
    title: 'Welfare organization responsibilities',
    body: 'Welfare organizations must be verified by an administrator before requesting donations. Organizations are responsible for collecting accepted donations on time, verifying pickup with the one-time code provided, inspecting food on receipt, and distributing it responsibly.',
  },
  {
    title: 'Food safety',
    body: 'FoodBridge does not certify any food as safe. Receiving organizations inspect every donation before distribution and may decline food that does not meet their standards.',
  },
  {
    title: 'Pickup verification',
    body: 'Each accepted donation uses a one-time pickup code and QR token. Codes are single-use, expire, and must only be shared between the donor and the assigned welfare organization for that pickup.',
  },
  {
    title: 'Accounts',
    body: 'You are responsible for activity under your account. Accounts that misuse the platform, provide false information, or repeatedly fail pickups may be suspended by an administrator.',
  },
  {
    title: 'Availability',
    body: 'We work to keep FoodBridge available and accurate, but listings depend on information provided by users and availability can change. FoodBridge is provided as-is for community food rescue.',
  },
  {
    title: 'Contact',
    body: 'Questions about these terms: email muhammadibsam63@gmail.com or message us on WhatsApp at +92 322 8742404.',
  },
];

export default function TermsPage() {
  return (
    <main className="bg-canvas">
      <section className="container-x py-16 sm:py-20">
        <Reveal className="mx-auto max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald">Legal</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink">Terms of Service</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            These terms explain how donors and welfare organizations use FoodBridge to rescue surplus food across
            Karachi.
          </p>
          <div className="mt-10 space-y-8">
            {SECTIONS.map((section) => (
              <div key={section.title}>
                <h2 className="font-display text-lg font-bold text-ink">{section.title}</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{section.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-12 text-sm text-muted">
            See also our{' '}
            <Link href="/privacy" className="font-semibold text-emerald underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </p>
        </Reveal>
      </section>
    </main>
  );
}
