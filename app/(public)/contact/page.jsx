import Link from 'next/link';
import { Clock, Mail, MapPin, MessageSquareText, Phone } from 'lucide-react';
import { getSettings } from '@/lib/settings';
import ContactForm from '@/components/forms/ContactForm';
import Reveal from '@/components/anim/Reveal';
import { PUBLIC_FAQ } from '@/components/public/faqItems';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Contact',
  description: 'Contact the FoodBridge team for help with donations, organization verification, pickups or your account.',
};

export default async function ContactPage() {
  const settings = await getSettings();

  const info = [
    { icon: Mail, label: 'Email', value: settings.contactEmail },
    { icon: Phone, label: 'Phone', value: settings.contactPhone },
    { icon: MapPin, label: 'Office', value: settings.officeAddress },
    { icon: Clock, label: 'Support hours', value: settings.supportHours },
  ];

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="container-x py-14 sm:py-16">
          <Reveal className="max-w-2xl">
            <span className="eyebrow">Contact</span>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-[44px] sm:leading-tight">
              Talk to the FoodBridge team
            </h1>
            <p className="mt-4 text-[16px] leading-relaxed text-muted">
              Questions about donating food, verifying your organization, pickup codes or your account? Send a message
              and our team will reply within one working day.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="bg-canvas py-12 sm:py-16">
        <div className="container-x grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <Reveal>
            <ContactForm />
          </Reveal>

          <div className="space-y-5">
            <Reveal delay={0.05} className="card p-6">
              <h2 className="font-display text-lg font-bold text-ink">Support information</h2>
              <ul className="mt-4 space-y-4">
                {info.map((item) => (
                  <li key={item.label} className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-forest">
                      <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{item.label}</p>
                      <p className="mt-0.5 break-words text-sm font-medium text-ink">{item.value}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal delay={0.1} className="card p-6">
              <h2 className="font-display text-lg font-bold text-ink">Quick answers</h2>
              <p className="mt-1 text-sm text-muted">The most common questions we receive:</p>
              <ul className="mt-4 space-y-2.5">
                {PUBLIC_FAQ.slice(0, 5).map((item, index) => (
                  <li key={item.q}>
                    <Link
                      href={`/#faq`}
                      className="flex items-start gap-2.5 rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm font-medium text-ink transition hover:border-emerald/40 hover:bg-mint/40"
                    >
                      <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" />
                      {item.q}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Looking for an instant answer? Use the <strong className="font-semibold text-ink">Ask AI</strong> button
                in the corner of the page.
              </p>
            </Reveal>

            <Reveal delay={0.15} className="rounded-2xl border border-emerald-100 bg-mint/70 p-5 text-sm leading-relaxed text-forest">
              <strong className="font-bold">Food safety concern?</strong> If you received food that did not match its
              listing, do not use it. Contact us with the donation details so the admin team can review the listing.
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
