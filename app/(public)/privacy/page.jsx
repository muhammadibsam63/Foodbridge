import Link from 'next/link';
import Reveal from '@/components/anim/Reveal';

export const metadata = {
  title: 'Privacy Policy',
  description: 'How FoodBridge collects, uses and protects your information.',
};

const SECTIONS = [
  {
    title: 'Information we collect',
    body: 'When you create an account we collect your name, email address, phone number and role (donor or welfare organization). Donors provide donation details and pickup information; welfare organizations provide organization details for verification. We also store records of donations, requests, pickups and notifications created through the platform.',
  },
  {
    title: 'How we use your information',
    body: 'Your information is used to operate FoodBridge: matching surplus food with verified welfare organizations, coordinating pickups, sending notifications about your donations and requests, verifying organizations, and keeping the platform secure. We do not sell your personal information.',
  },
  {
    title: 'Pickup addresses and privacy',
    body: 'Public pages show only the approximate pickup area. A precise pickup address is shared only with the verified welfare organization whose request the donor has accepted, and only for coordinating that pickup.',
  },
  {
    title: 'Account security',
    body: 'Passwords are stored hashed, sessions use secure HTTP-only cookies, and access to dashboards and APIs is restricted by role. You are responsible for keeping your account credentials private.',
  },
  {
    title: 'Cookies',
    body: 'FoodBridge uses essential cookies to keep you signed in and to protect your session. We do not use advertising trackers.',
  },
  {
    title: 'Your choices',
    body: 'You can update your profile information from your dashboard at any time. To ask about your data or request account removal, contact us using the details below.',
  },
  {
    title: 'Contact',
    body: 'Questions about this policy: email muhammadibsam63@gmail.com or message us on WhatsApp at +92 322 8742404.',
  },
];

export default function PrivacyPage() {
  return (
    <main className="bg-canvas">
      <section className="container-x py-16 sm:py-20">
        <Reveal className="mx-auto max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald">Legal</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink">Privacy Policy</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            FoodBridge connects surplus food with verified welfare organizations across Karachi. This page explains, in
            plain language, what information we collect and how we protect it.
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
            <Link href="/terms" className="font-semibold text-emerald underline underline-offset-2">
              Terms of Service
            </Link>
            .
          </p>
        </Reveal>
      </section>
    </main>
  );
}
