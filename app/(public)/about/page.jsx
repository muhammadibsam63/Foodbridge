import Image from 'next/image';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  Eye,
  HeartHandshake,
  Leaf,
  QrCode,
  ShieldCheck,
  Sparkles,
  Target,
  ThermometerSun,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Reveal from '@/components/anim/Reveal';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'About',
  description: 'FoodBridge connects surplus food with verified welfare organizations across Karachi. Read our mission, vision and food safety commitment.',
};

const SAFETY_COMMITMENTS = [
  {
    icon: ThermometerSun,
    title: 'Timing and storage rules before listing',
    text: 'Cooked meals at room temperature, hot holding, refrigerated and frozen food each have a maximum age from preparation to the end of the pickup window. Donations outside these limits cannot be published.',
  },
  {
    icon: ClipboardCheck,
    title: 'Honest declarations, no false promises',
    text: 'Donors declare preparation time, storage conditions and handling details. FoodBridge shows these facts as declared. The platform never labels a donation as certified safe.',
  },
  {
    icon: Eye,
    title: 'Inspection at handover',
    text: 'Receiving organizations are required to inspect the food (smell, appearance, packaging, temperature) before they accept it at pickup. They can refuse food that does not match the listing.',
  },
  {
    icon: QrCode,
    title: 'Accountable pickups',
    text: 'A one-time pickup code and QR token confirm each handover. Codes expire and cannot be reused, so every completed donation has a verified record.',
  },
  {
    icon: Sparkles,
    title: 'AI guidance, never AI certification',
    text: 'AI food safety guidance gives practical handling tips and flags missing information. It cannot mark food as safe and never replaces the judgment of trained food handlers.',
  },
];

const WORKFLOW = [
  { title: 'Donor lists food', text: 'Details are validated on the server. Unsafe timing or missing information is blocked or flagged.' },
  { title: 'Verified organization requests', text: 'Only approved organizations can request. Public pages show the pickup area, never the private address.' },
  { title: 'Donor accepts one request', text: 'Accepting is atomic. Other pending requests close automatically so the same food is never promised twice.' },
  { title: 'Ready for pickup and code issued', text: 'The donor marks the donation ready. A one-time 6-digit code and QR token are generated.' },
  { title: 'Pickup verified', text: 'The organization enters the code or scans the QR. The code is consumed and the donor and organization are notified.' },
  { title: 'Distribution recorded', text: 'The organization records how the food was distributed, closing the loop with real data on the impact page.' },
];

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="container-x py-16 text-center sm:py-20">
          <Reveal className="mx-auto max-w-3xl">
            <span className="eyebrow justify-center">About FoodBridge</span>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-[52px]">
              We connect good food with people who need it most.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-[17px] leading-relaxed text-muted">
              FoodBridge is an AI-assisted food donation and welfare management platform built for Karachi. We help
              donors move surplus food quickly and help verified welfare organizations find, collect and record it.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Mission & vision */}
      <section className="bg-canvas py-16 sm:py-20">
        <div className="container-x grid gap-6 lg:grid-cols-2">
          <Reveal className="card p-7 sm:p-9">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-white">
              <Target className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-2xl font-extrabold">Our mission</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">
              To rescue edible surplus food across Karachi and route it safely to verified welfare organizations, with
              transparency at every step of the handover.
            </p>
            <ul className="mt-5 space-y-2.5 text-[15px] text-ink/85">
              <li className="flex gap-2.5"><Leaf className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /> Reduce food waste from kitchens, events and bakeries.</li>
              <li className="flex gap-2.5"><HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /> Make surplus food easy to find for community kitchens.</li>
              <li className="flex gap-2.5"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald" aria-hidden="true" /> Keep every handover safe, verified and traceable.</li>
            </ul>
          </Reveal>

          <Reveal delay={0.08} className="relative overflow-hidden rounded-2xl border border-line bg-forest p-7 text-white shadow-card sm:p-9">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
            <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12 text-mint">
              <Eye className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="relative mt-5 text-2xl font-extrabold text-white">Our vision</h2>
            <p className="relative mt-3 text-[16px] leading-relaxed text-emerald-50/80">
              A Karachi where good food never goes to waste while families go hungry, and where any restaurant, caterer
              or household can turn surplus into a reliable meal for a neighbour in minutes.
            </p>
            <div className="relative mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.07] p-4">
                <p className="text-sm font-bold text-white">For donors</p>
                <p className="mt-1 text-[13px] leading-relaxed text-mint/80">A simple, trustworthy way to give surplus food.</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.07] p-4">
                <p className="text-sm font-bold text-white">For organizations</p>
                <p className="mt-1 text-[13px] leading-relaxed text-mint/80">A dependable source of meals with clear records.</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* The problem */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <span className="eyebrow">The food wastage problem</span>
            <h2 className="mt-3 text-3xl font-extrabold leading-tight sm:text-[38px]">
              Karachi cooks more food than it shares.
            </h2>
            <div className="mt-4 space-y-3 text-[16px] leading-relaxed text-muted">
              <p>
                Karachi is one of the world&apos;s largest cities, with thousands of restaurants, hotels, caterers,
                bakeries and wedding halls preparing food every day. When a function ends or a kitchen closes, a large
                share of perfectly edible food is thrown away.
              </p>
              <p>
                Globally, the Food and Agriculture Organization estimates that roughly one-third of food produced for
                people is lost or wasted. In Pakistan, food insecurity remains widespread, and welfare organizations
                that serve low-income families often lack a steady supply of meals.
              </p>
              <p>
                The gap is not only food. It is coordination. Donors do not know which organization can collect food
                today, and organizations do not know where surplus is available. FoodBridge closes that gap.
              </p>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                { icon: Trash2, stat: 'Wasted', text: 'Edible surplus goes to landfill' },
                { icon: UtensilsCrossed, stat: 'Needed', text: 'Community kitchens need steady meals' },
                { icon: Building2, stat: 'Missing', text: 'No trusted link between the two' },
              ].map((item) => (
                <div key={item.stat} className="rounded-2xl border border-line bg-canvas p-4">
                  <item.icon className="h-5 w-5 text-emerald" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-bold text-ink">{item.stat}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{item.text}</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.08} className="relative">
            <div className="grid grid-cols-2 gap-4">
              <div className="relative col-span-2 aspect-[16/9] overflow-hidden rounded-3xl border border-line shadow-card">
                <Image src="/images/cooked.jpg" alt="Freshly cooked biryani that could be shared instead of wasted" fill sizes="(max-width: 1024px) 92vw, 540px" className="object-cover" />
              </div>
              <div className="relative aspect-square overflow-hidden rounded-3xl border border-line shadow-card">
                <Image src="/images/bakery.jpg" alt="Fresh bakery bread" fill sizes="(max-width: 1024px) 45vw, 260px" className="object-cover" />
              </div>
              <div className="relative aspect-square overflow-hidden rounded-3xl border border-line shadow-card">
                <Image src="/images/fruits.jpg" alt="Fresh fruit basket" fill sizes="(max-width: 1024px) 45vw, 260px" className="object-cover" />
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-emerald-100 bg-mint/70 px-5 py-4 text-sm leading-relaxed text-forest">
              <strong className="font-bold">Our answer:</strong> a shared platform where surplus food is listed in
              minutes, verified organizations request it, and every pickup is confirmed with a one-time code.
            </div>
          </Reveal>
        </div>
      </section>

      {/* Workflow */}
      <section className="bg-canvas py-16 sm:py-20">
        <div className="container-x">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="eyebrow justify-center">Platform workflow</span>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-[38px]">How a donation moves through FoodBridge</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">
              Every step is checked on the server, timestamped and recorded in an audit trail.
            </p>
          </Reveal>
          <Reveal stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WORKFLOW.map((step, index) => (
              <div key={step.title} className="card p-6">
                <span className="num flex h-10 w-10 items-center justify-center rounded-xl bg-mint font-display text-sm font-extrabold text-forest">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-4 text-[16px] font-bold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Food safety commitment */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-x">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="eyebrow justify-center">Our commitment to food safety</span>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-[38px]">Safe by design, honest by default</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">
              FoodBridge is not a food inspector and does not certify food. We build guardrails that make safe handling
              the easy path and make risky donations hard to publish.
            </p>
          </Reveal>
          <div className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-2">
            {SAFETY_COMMITMENTS.map((item, index) => (
              <Reveal key={item.title} delay={index * 0.04} className={`card flex gap-4 p-6 ${index === SAFETY_COMMITMENTS.length - 1 ? 'sm:col-span-2' : ''}`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-mint text-forest">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[16px] font-bold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Social impact CTA */}
      <section className="bg-canvas pb-20">
        <div className="container-x">
          <Reveal className="relative overflow-hidden rounded-[32px] bg-forest px-6 py-12 text-white sm:px-12">
            <div className="pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-emerald/40 blur-3xl" aria-hidden="true" />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-mint">Social impact</span>
                <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-[36px]">
                  Join the bridge between surplus and need.
                </h2>
                <p className="mt-3 text-[16px] leading-relaxed text-emerald-50/80">
                  Whether you run a restaurant or a community kitchen, your next donation starts with one account.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button href="/register/donor" variant="white" size="lg">
                  Donate Food
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button href="/register/welfare" variant="ghost" size="lg" className="text-white hover:bg-white/10">
                  Register Organization
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
