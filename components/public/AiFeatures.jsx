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
import { cn } from '@/utils/cn';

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
    <section className="section relative overflow-hidden bg-gradient-to-b from-canvas via-mint/40 to-canvas">
      <div className="pointer-events-none absolute -right-32 top-10 h-80 w-80 rounded-full bg-mint blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-32 bottom-0 h-72 w-72 rounded-full bg-fresh/10 blur-3xl" aria-hidden="true" />
      <div className="container-x relative">
        <div className="grid gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-start lg:gap-14">
          <Reveal className="lg:sticky lg:top-28">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-mint/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-gold-deep">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-fresh" aria-hidden="true" />
              Intelligence with guardrails
            </span>
            <h2 className="mt-5 text-balance font-display text-[32px] font-extrabold leading-[1.08] tracking-tight text-ivory sm:text-[42px] lg:text-[46px]">
              AI that assists people. Rules that protect them.
            </h2>
            <p className="lead mt-5 max-w-md">
              FoodBridge uses AI where it adds real value: writing, explaining and summarising. Safety checks,
              permissions and ranking stay deterministic and server-side.
            </p>
            <div className="fb-shine relative mt-8 overflow-hidden rounded-[28px] border border-forest-900 bg-gradient-to-br from-forest-900 via-forest to-emerald-800 p-6 text-white shadow-lift sm:p-7">
              <div
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
                aria-hidden="true"
              />
              <div className="relative">
                <p className="flex items-center gap-2.5 font-display text-[16px] font-extrabold text-white">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-mint">
                    <Icon icon={faBan} className="h-4 w-4" />
                  </span>
                  What AI never does
                </p>
                <ul className="mt-5 space-y-3 text-sm leading-relaxed text-emerald-50/90">
                  {NEVER.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-mint" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>

          <Reveal stagger className="grid gap-4 sm:grid-cols-2">
            {FEATURES.map((feature, index) => (
              <article
                key={feature.title}
                className={cn(
                  'group relative overflow-hidden rounded-[26px] transition duration-300 hover:-translate-y-1',
                  feature.featured
                    ? 'border border-forest-900 bg-gradient-to-br from-forest-900 via-forest to-emerald-800 p-6 shadow-lift sm:col-span-2 sm:flex sm:items-start sm:gap-5 sm:p-8'
                    : 'border border-line bg-graphite p-6 shadow-card hover:border-gold/35 hover:shadow-lift'
                )}
              >
                {feature.featured ? (
                  <div
                    className="pointer-events-none absolute inset-0 opacity-25"
                    style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
                    aria-hidden="true"
                  />
                ) : null}
                <span
                  className={cn(
                    'relative flex shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105',
                    feature.featured
                      ? 'h-14 w-14 bg-white/10 text-mint'
                      : index % 2 === 0
                        ? 'h-11 w-11 bg-gradient-to-br from-gold to-fresh text-white shadow-gold'
                        : 'h-11 w-11 bg-mint text-gold-deep'
                  )}
                >
                  <Icon icon={feature.icon} className={feature.featured ? 'h-6 w-6' : 'h-5 w-5'} />
                </span>
                <div className={cn('relative', feature.featured ? 'mt-4 sm:mt-0' : 'mt-4')}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={cn(
                        'font-display font-extrabold tracking-tight',
                        feature.featured ? 'text-[22px] text-white' : 'text-[17px] text-ink'
                      )}
                    >
                      {feature.title}
                    </h3>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                        feature.featured ? 'bg-white/15 text-mint' : 'bg-mint text-gold-deep'
                      )}
                    >
                      {feature.tag}
                    </span>
                  </div>
                  <p className={cn('mt-2 text-sm leading-relaxed', feature.featured ? 'max-w-lg text-[15px] text-emerald-50/85' : 'text-muted')}>
                    {feature.text}
                  </p>
                </div>
              </article>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
