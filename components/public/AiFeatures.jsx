import {
  faBan,
  faChartLine,
  faFileLines,
  faMagnifyingGlass,
  faRobot,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Reveal from '@/components/anim/Reveal';

const FEATURES = [
  {
    icon: faRobot,
    title: 'AI Food Assistant',
    text: 'A chat helper that answers questions about donating, requesting food, pickup codes and accounts, in English or Urdu. Try the Ask AI button on this page.',
    tag: 'AI',
    featured: true,
  },
  {
    icon: faMagnifyingGlass,
    title: 'Smart donation matching',
    text: 'Ranks verified organizations by distance, capacity, food-type experience and pickup history. The database decides the order, not the model.',
    tag: 'Database-first',
  },
  {
    icon: faFileLines,
    title: 'AI description writer',
    text: 'Donors enter the basic details and get a clear, honest description draft to review, edit and approve before publishing.',
    tag: 'AI',
  },
  {
    icon: faShieldHalved,
    title: 'Food safety guidance',
    text: 'Educational handling tips based on food type, preparation time and storage. It flags missing details and never certifies food as safe.',
    tag: 'Rules + AI',
  },
  {
    icon: faChartLine,
    title: 'AI impact insights',
    text: 'Admin-only analysis of real platform totals: trends, popular categories, active areas, bottlenecks and improvement ideas.',
    tag: 'AI',
  },
];

const NEVER = [
  'It never marks food as safe or certified.',
  'It never changes availability or donation statuses.',
  'It never invents statistics in reports or insights.',
];

export default function AiFeatures() {
  return (
    <section className="section relative overflow-hidden bg-canvas">
      <div className="pointer-events-none absolute -right-32 top-10 h-80 w-80 rounded-full bg-mint blur-3xl" aria-hidden="true" />
      <div className="container-x relative">
        <div className="grid gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-start lg:gap-14">
          <Reveal className="lg:sticky lg:top-28">
            <span className="eyebrow">
              <span className="h-px w-7 bg-emerald/50" aria-hidden="true" />
              Intelligence with guardrails
            </span>
            <h2 className="h-section mt-4 text-balance">AI that assists people. Rules that protect them.</h2>
            <p className="lead mt-4 max-w-md">
              FoodBridge uses AI where it adds real value: writing, explaining and summarising. Safety checks,
              permissions and ranking stay deterministic and server-side.
            </p>
            <div className="mt-7 overflow-hidden rounded-3xl bg-forest p-6 text-white shadow-lift">
              <p className="flex items-center gap-2 font-display text-[15px] font-extrabold text-white">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-emerald-50">
                  <Icon icon={faBan} className="h-4 w-4" />
                </span>
                What AI never does
              </p>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-emerald-50/85">
                {NEVER.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-mint" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal stagger className="grid gap-4 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <article
                key={feature.title}
                className={
                  feature.featured
                    ? 'group relative overflow-hidden rounded-3xl border border-emerald-100 bg-mint/60 p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:col-span-2 sm:flex sm:items-start sm:gap-5 sm:p-7'
                    : 'group card card-hover p-6'
                }
              >
                <span
                  className={`flex shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 ${
                    feature.featured ? 'h-14 w-14 bg-forest text-white shadow-lift' : 'h-11 w-11 bg-mint text-softemerald'
                  }`}
                >
                  <Icon icon={feature.icon} className={feature.featured ? 'h-6 w-6' : 'h-5 w-5'} />
                </span>
                <div className={feature.featured ? 'mt-4 sm:mt-0' : 'mt-4'}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-[17px] font-extrabold text-ink">{feature.title}</h3>
                    <span className="rounded-full bg-graphite px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-softemerald shadow-soft">
                      {feature.tag}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
                </div>
              </article>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
