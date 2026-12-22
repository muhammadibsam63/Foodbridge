import { Bot, FileText, LineChart, ScanSearch, ShieldAlert } from 'lucide-react';

const FEATURES = [
  {
    icon: Bot,
    title: 'AI Food Assistant',
    text: 'A chat helper that answers questions about donating, requesting food, pickup codes and accounts, in English or Urdu.',
    tag: 'Gemini',
  },
  {
    icon: ScanSearch,
    title: 'Smart donation matching',
    text: 'Ranks verified organizations by distance, capacity, food-type experience and pickup history. The database decides the order, not the model.',
    tag: 'Database-first',
  },
  {
    icon: FileText,
    title: 'AI description writer',
    text: 'Donors enter the basic details and get a clear, honest description draft to review, edit and approve before publishing.',
    tag: 'Gemini',
  },
  {
    icon: ShieldAlert,
    title: 'Food safety guidance',
    text: 'Educational handling tips based on food type, preparation time and storage. It flags missing details and never certifies food as safe.',
    tag: 'Rules + AI',
  },
  {
    icon: LineChart,
    title: 'AI impact insights',
    text: 'Admin-only analysis of real platform totals: trends, popular categories, active areas, bottlenecks and improvement ideas.',
    tag: 'Gemini',
  },
];

export default function AiFeatures() {
  return (
    <section className="bg-canvas py-20">
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div className="lg:sticky lg:top-28">
            <span className="eyebrow">Intelligence with guardrails</span>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-[38px] sm:leading-tight">AI that assists people. Rules that protect them.</h2>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-muted">
              FoodBridge uses Google Gemini where it adds real value: writing, explaining and summarising. Safety checks,
              permissions and ranking stay deterministic and server-side.
            </p>
            <div className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-soft">
              <p className="text-sm font-bold text-ink">What AI never does</p>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-muted">
                <li>• It never marks food as safe or certified.</li>
                <li>• It never changes availability, prices or statuses.</li>
                <li>• It never invents statistics in reports or insights.</li>
              </ul>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {FEATURES.map((feature, index) => (
              <article
                key={feature.title}
                className={`card p-6 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift ${index === 0 ? 'sm:col-span-2 sm:flex sm:items-start sm:gap-5' : ''}`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-mint text-forest">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className={index === 0 ? 'mt-4 sm:mt-0' : 'mt-4'}>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-[17px] font-bold text-ink">{feature.title}</h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
                  <span className="mt-3 inline-flex rounded-full bg-canvas px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-forest">
                    {feature.tag}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
