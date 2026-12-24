import Link from 'next/link';
import {
  faArrowRight,
  faCircleQuestion,
  faClock,
  faComments,
  faEnvelope,
  faLocationDot,
  faPhone,
  faShieldHalved,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { getSettings } from '@/lib/settings';
import ContactForm from '@/components/forms/ContactForm';
import Reveal from '@/components/anim/Reveal';
import PageHero from '@/components/public/PageHero';
import { PUBLIC_FAQ } from '@/components/public/faqItems';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Contact',
  description: 'Contact the FoodBridge team for help with donations, organization verification, pickups or your account.',
};

export default async function ContactPage() {
  const settings = await getSettings();

  const info = [
    settings.contactEmail
      ? { icon: faEnvelope, label: 'Email', value: settings.contactEmail, href: `mailto:${settings.contactEmail}` }
      : null,
    settings.contactPhone
      ? { icon: faPhone, label: 'Phone', value: settings.contactPhone, href: `tel:${String(settings.contactPhone).replace(/[^+\d]/g, '')}` }
      : null,
    settings.officeAddress ? { icon: faLocationDot, label: 'Office', value: settings.officeAddress } : null,
    settings.supportHours ? { icon: faClock, label: 'Support hours', value: settings.supportHours } : null,
  ].filter(Boolean);

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={
          <>
            Talk to the <span className="text-emerald">FoodBridge team</span>
          </>
        }
        description="Questions about donating food, verifying your organization, pickup codes or your account? Send a message and our team will reply within one working day."
        image="/images/impact.jpg"
        imageAlt="Community members supported by FoodBridge donations"
      >
        <div className="mt-7 flex flex-wrap items-center gap-2.5">
          <span className="chip px-4 py-2 text-[13px]">
            <Icon icon={faClock} className="h-3.5 w-3.5 text-emerald" />
            Reply within one working day
          </span>
          <span className="chip px-4 py-2 text-[13px]">
            <Icon icon={faComments} className="h-3.5 w-3.5 text-emerald" />
            Instant answers with Ask AI
          </span>
        </div>
      </PageHero>

      <section className="relative overflow-hidden bg-canvas py-12 sm:py-16">
        <div className="pointer-events-none absolute -left-32 top-24 h-80 w-80 rounded-full bg-mint blur-3xl" aria-hidden="true" />
        <div className="container-x relative grid gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
          <Reveal className="min-w-0">
            <ContactForm />
          </Reveal>

          <div className="min-w-0 space-y-5">
            <Reveal delay={0.05} className="card overflow-hidden shadow-card">
              <div className="border-b border-line bg-soft/70 px-6 py-5">
                <h2 className="font-display text-lg font-extrabold text-ink">Support information</h2>
                <p className="mt-0.5 text-sm text-muted">Reach us directly, or use the form.</p>
              </div>
              <ul className="divide-y divide-line px-6">
                {info.map((item) => (
                  <li key={item.label} className="flex items-start gap-3.5 py-4">
                    <span className="icon-tile h-11 w-11 shrink-0">
                      <Icon icon={item.icon} className="h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{item.label}</p>
                      {item.href ? (
                        <a href={item.href} className="mt-0.5 block break-words text-sm font-bold text-ink transition hover:text-softemerald">
                          {item.value}
                        </a>
                      ) : (
                        <p className="mt-0.5 break-words text-sm font-bold text-ink">{item.value}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal delay={0.1} className="card p-6 shadow-card sm:p-7">
              <h2 className="flex items-center gap-2.5 font-display text-lg font-extrabold text-ink">
                <span className="icon-tile h-10 w-10 rounded-xl">
                  <Icon icon={faCircleQuestion} className="h-4 w-4" />
                </span>
                Quick answers
              </h2>
              <p className="mt-2 text-sm text-muted">The most common questions we receive:</p>
              <ul className="mt-4 space-y-2.5">
                {PUBLIC_FAQ.slice(0, 5).map((item) => (
                  <li key={item.q}>
                    <Link
                      href="/#faq"
                      className="group flex items-center gap-3 rounded-2xl border border-line bg-canvas px-4 py-3.5 text-sm font-semibold text-ink transition hover:border-emerald/40 hover:bg-mint/50 active:scale-[0.99]"
                    >
                      <span className="flex-1">{item.q}</span>
                      <Icon icon={faArrowRight} className="h-3.5 w-3.5 shrink-0 text-emerald transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
                <Icon icon={faComments} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
                <span>
                  Looking for an instant answer? Use the <strong className="font-bold text-ink">Ask AI</strong> button in
                  the corner of the page.
                </span>
              </p>
            </Reveal>

            <Reveal delay={0.15} className="rounded-3xl border border-[#5A4A2A] bg-[#2E2A1E] p-5 text-sm leading-relaxed text-[#D9B878] sm:p-6">
              <p className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-graphite text-[#D9B878] shadow-soft">
                  <Icon icon={faTriangleExclamation} className="h-4 w-4" />
                </span>
                <span>
                  <strong className="font-extrabold">Food safety concern?</strong> If you received food that did not match
                  its listing, do not use it. Contact us with the donation details so the admin team can review the
                  listing.
                </span>
              </p>
            </Reveal>

            <Reveal delay={0.2} className="flex items-start gap-3 rounded-3xl border border-emerald-100 bg-mint/70 p-5 text-sm leading-relaxed text-softemerald sm:p-6">
              <Icon icon={faShieldHalved} className="mt-0.5 h-5 w-5 shrink-0 text-emerald" />
              <p>
                <strong className="font-extrabold">Organization verification pending?</strong> Include your organization
                name and registration number in your message so we can find your application quickly.
              </p>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
