'use client';

import { useEffect, useState } from 'react';
import { faAward, faCertificate, faCrown, faMedal, faStar, faTrophy } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { apiFetch } from '@/utils/api';
import { cn } from '@/utils/cn';

/*
 * Badges / points / leaderboard UI. Fully defensive: pass whatever the API
 * returned (several spellings accepted) and the panel renders only what
 * exists. With no gamification data it renders nothing — never fake ranks.
 */
function pickBadges(data) {
  const raw = data?.badges || data?.achievements || data?.gamification?.badges || [];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((b) => (typeof b === 'string' ? { label: b } : { label: b?.label || b?.name || b?.title, hint: b?.hint || b?.description, earned: b?.earned }))
    .filter((b) => b.label);
}

function pickLeaderboard(data) {
  const raw = data?.leaderboard || data?.topContributors || data?.gamification?.leaderboard || [];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => ({
      name: row?.name || row?.displayName || row?.organization || row?.orgName,
      points: Number(row?.points ?? row?.score ?? row?.mealsEstimate ?? row?.meals ?? row?.completed ?? NaN),
      note: row?.note || row?.area || '',
    }))
    .filter((row) => row.name)
    .slice(0, 5);
}

export default function GamificationPanel({ data, title = 'Recognition', className, showCertificate = true }) {
  const toast = useToast();
  const [fetched, setFetched] = useState(null);
  const [certificate, setCertificate] = useState(null);
  const [certBusy, setCertBusy] = useState(false);
  const source = fetched || data;
  const badges = pickBadges(source).filter((b) => b.earned !== false);
  const leaderboard = pickLeaderboard(source);
  const points = Number(source?.points ?? source?.gamification?.points ?? source?.score ?? NaN);
  const level = source?.level || source?.gamification?.level || '';
  const hasPoints = Number.isFinite(points) && points > 0;
  const hasData = badges.length || leaderboard.length || hasPoints || level;

  // Dashboards pass summary data; when it carries no gamification, load the
  // real /api/gamification/me + leaderboard instead of rendering nothing.
  useEffect(() => {
    if (hasData || fetched) return undefined;
    let alive = true;
    Promise.allSettled([apiFetch('/api/gamification/me'), apiFetch('/api/gamification/leaderboard?limit=5')]).then(
      ([me, board]) => {
        if (!alive) return;
        const gamification = me.status === 'fulfilled' ? me.value.gamification : null;
        const leaders = board.status === 'fulfilled' ? board.value.leaderboard || board.value.donors || [] : [];
        if (gamification || leaders.length) setFetched({ gamification, leaderboard: leaders });
      }
    );
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function openCertificate() {
    setCertBusy(true);
    try {
      const res = await apiFetch('/api/gamification/certificate');
      setCertificate(res.certificate);
    } catch (err) {
      toast.error('Certificate unavailable', err.message);
    } finally {
      setCertBusy(false);
    }
  }

  if (!hasData && !certificate) return null;

  return (
    <section className={cn('card overflow-hidden', className)} aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <h2 className="flex items-center gap-2.5 font-display text-[17px] font-extrabold text-ivory">
          <span className="icon-tile h-9 w-9 rounded-xl">
            <Icon icon={faTrophy} className="h-4 w-4" />
          </span>
          <span>{title}</span>
        </h2>
        {showCertificate ? (
          <Button size="sm" variant="outline" loading={certBusy} onClick={openCertificate} className="ml-auto">
            {!certBusy ? <Icon icon={faCertificate} className="h-3.5 w-3.5" /> : null}
            My certificate
          </Button>
        ) : null}
        {hasPoints || level ? (
          <span className="badge border-gold/40 bg-[#2E2A1E] text-gold-soft">
            <Icon icon={faStar} className="h-3 w-3" aria-hidden="true" />
            {hasPoints ? `${points.toLocaleString('en-US')} points` : ''}
            {hasPoints && level ? ' · ' : ''}
            {level ? String(level) : ''}
          </span>
        ) : null}
      </div>

      <div className="grid gap-0 lg:grid-cols-2">
        {badges.length ? (
          <div className="p-5 sm:p-6">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">Badges earned</h3>
            <ul className="mt-3.5 flex flex-wrap gap-2">
              {badges.map((badge) => (
                <li
                  key={badge.label}
                  title={badge.hint || undefined}
                  className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-charcoal px-3.5 py-2 text-[13px] font-semibold text-cream"
                >
                  <Icon icon={faAward} className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  {badge.label}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {leaderboard.length ? (
          <div className={cn('p-5 sm:p-6', badges.length && 'border-t border-line lg:border-l lg:border-t-0')}>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">Leaderboard</h3>
            <ol className="mt-3.5 space-y-2">
              {leaderboard.map((row, index) => (
                <li
                  key={`${row.name}-${index}`}
                  className="flex min-h-[44px] items-center gap-3 rounded-2xl border border-line bg-charcoal/60 px-3.5 py-2"
                >
                  <span
                    className={cn(
                      'num flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold',
                      index === 0 ? 'bg-gold text-obsidian' : 'border border-line bg-graphite text-cream/80'
                    )}
                    aria-label={`Rank ${index + 1}`}
                  >
                    {index === 0 ? <Icon icon={faCrown} className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ivory">{row.name}</span>
                    {row.note ? <span className="block truncate text-xs text-muted">{row.note}</span> : null}
                  </span>
                  {Number.isFinite(row.points) ? (
                    <span className="num inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-gold">
                      <Icon icon={faMedal} className="h-3.5 w-3.5" aria-hidden="true" />
                      {row.points.toLocaleString('en-US')}
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>
      {certificate ? (
        <div className="border-t border-gold/30 bg-[#2E2A1E]/50 px-5 py-5 text-center sm:px-6" role="status">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold">FoodBridge certificate</p>
          <p className="mt-2 font-display text-xl font-extrabold text-ivory">{certificate.recipientName}</p>
          <p className="num mt-1 text-sm text-cream/85">
            {certificate.completed} completed · {certificate.points} points · {certificate.level}
          </p>
          <p className="mt-1 text-xs text-muted">
            Issued {new Date(certificate.issuedAt).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi' })} · Verification code{' '}
            <span className="num font-semibold text-gold-soft">{certificate.verificationCode}</span>
          </p>
          <Button size="sm" variant="ghost" className="mt-2" onClick={() => setCertificate(null)}>Close certificate</Button>
        </div>
      ) : null}
    </section>
  );
}
