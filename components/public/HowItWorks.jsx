import { Building2, Camera, HandHeart, QrCode, Send, ShieldCheck, Sparkles, ThumbsUp, UtensilsCrossed } from 'lucide-react';

const DONOR_STEPS = [
  {
    icon: UtensilsCrossed,
    title: 'List your surplus food',
    text: 'Add the food type, quantity, preparation time, pickup window and storage. AI can write the description for you.',
  },
  {
    icon: Sparkles,
    title: 'Check safety details',
    text: 'The platform checks timing and storage rules before listing. Unsafe or expired donations are blocked.',
  },
  {
    icon: ThumbsUp,
    title: 'Approve a request',
    text: 'Verified welfare organizations request your food. You choose who collects it.',
  },
  {
    icon: QrCode,
    title: 'Hand over with a pickup code',
    text: 'Mark the donation ready, then share the one-time code or QR. The pickup is confirmed only after verification.',
  },
];

const ORG_STEPS = [
  {
    icon: ShieldCheck,
    title: 'Get verified',
    text: 'Register your welfare organization and send your details for admin review.',
  },
  {
    icon: Send,
    title: 'Browse and request',
    text: 'See live donations with approximate pickup areas. Send a request with your collection plan.',
  },
  {
    icon: HandHeart,
    title: 'Collect the food',
    text: 'After the donor accepts, the exact pickup address is shared with your organization only.',
  },
  {
    icon: Building2,
    title: 'Verify and record distribution',
    text: 'Enter the donor pickup code or scan the QR, then record how the food was distributed.',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 bg-white py-20">
      <div className="container-x">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">How FoodBridge Works</span>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-[38px] sm:leading-tight">From surplus tray to shared table, in four clear steps.</h2>
          <p className="mt-4 text-[16px] leading-relaxed text-muted">
            One transparent workflow connects donors, verified welfare organizations and the people they serve.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-line bg-canvas p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-white">
                <Camera className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-bold">For donors</h3>
                <p className="text-sm text-muted">Restaurants, hotels, caterers, bakeries and households</p>
              </div>
            </div>
            <ol className="mt-6 space-y-5">
              {DONOR_STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-white font-display text-sm font-extrabold text-emerald">
                    {index + 1}
                  </span>
                  <div>
                    <h4 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                      <step.icon className="h-4 w-4 text-emerald" aria-hidden="true" />
                      {step.title}
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-3xl border border-line bg-forest p-6 text-white sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/12 text-mint">
                <HandHeart className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">For welfare organizations</h3>
                <p className="text-sm text-mint/80">Verified charities, community kitchens and relief teams</p>
              </div>
            </div>
            <ol className="mt-6 space-y-5">
              {ORG_STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 font-display text-sm font-extrabold text-mint">
                    {index + 1}
                  </span>
                  <div>
                    <h4 className="flex items-center gap-2 text-[15px] font-bold text-white">
                      <step.icon className="h-4 w-4 text-mint" aria-hidden="true" />
                      {step.title}
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-emerald-50/75">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
