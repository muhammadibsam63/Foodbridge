'use client';

import { useState } from 'react';
import {
  faBuilding,
  faCircleCheck,
  faClipboardList,
  faDownload,
  faFileCsv,
  faShieldHalved,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { downloadFile } from '@/utils/api';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/utils/cn';
import { DialogError } from '../_shared';
import { AbuseReportsPanel } from '@/components/dashboard/AdminOpsPanels';

const REPORTS = [
  { value: 'donations', label: 'Donations', icon: faFileCsv, description: 'Every donation with category, status, quantity, storage, pickup area, preparation and pickup times, donor, accepting organization, and lifecycle timestamps.' },
  { value: 'organizations', label: 'Welfare organizations', icon: faBuilding, description: 'Organizations with registration number, contact person, area, daily capacity, verification status and note, completed pickups and review dates.' },
  { value: 'requests', label: 'Donation requests', icon: faClipboardList, description: 'Requests with donation, organization, requested quantity, status, pickup contact, lifecycle timestamps and response notes.' },
  { value: 'users', label: 'Users', icon: faUsers, description: 'Accounts with role, status, email verification, suspension reason, creation date and last login. Optionally filtered by role.' },
];

const EXPORT_FACTS = [
  'UTF-8 CSV with a header row; opens in Excel, Google Sheets and Numbers.',
  'Up to 5,000 most recent matching records, newest first.',
  'Dates are exported in ISO 8601 (UTC) format so they sort correctly.',
  'The file name includes the report type and export date.',
];

function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export default function AdminReportsPage() {
  const toast = useToast();
  const [type, setType] = useState('donations');
  const [role, setRole] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [lastExport, setLastExport] = useState('');

  const active = REPORTS.find((r) => r.value === type) || REPORTS[0];

  function validate() {
    if (from && to && from > to) {
      setError('The start date must be before or equal to the end date.');
      return false;
    }
    setError('');
    return true;
  }

  async function handleDownload() {
    if (!validate()) return;
    setDownloading(true);
    try {
      const params = new URLSearchParams({ type });
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      if (type === 'users' && role) params.set('role', role);
      await downloadFile(`/api/admin/reports?${params.toString()}`, `foodbridge-${type}.csv`);
      setLastExport(active.label);
      toast.success('Report downloaded', `Your ${active.label.toLowerCase()} CSV export was saved. The export is recorded in the activity log.`);
    } catch (err) {
      setError(err.message || 'Could not download the report.');
      toast.error('Download failed', err.message);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Reports"
        title="Reports & CSV export"
        description="Export live data from the FoodBridge database as CSV, ready for spreadsheets, funder reports or impact reviews. Every export is recorded in the activity log."
      />

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Report type">
            {REPORTS.map((report) => {
              const selected = type === report.value;
              return (
                <button
                  key={report.value}
                  type="button"
                  onClick={() => { setType(report.value); setError(''); }}
                  aria-pressed={selected}
                  className={cn(
                    'card p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lift',
                    selected ? 'border-emerald ring-2 ring-emerald/15' : 'hover:border-emerald/40'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={cn('flex h-10 w-10 items-center justify-center rounded-2xl', selected ? 'bg-forest text-white' : 'bg-mint text-softemerald')}>
                      <Icon icon={report.icon} className="h-4 w-4" />
                    </span>
                    <span className="font-display text-sm font-bold text-ink">{report.label}</span>
                    {selected ? <Icon icon={faCircleCheck} className="ml-auto h-4 w-4 text-fresh" /> : null}
                  </span>
                  <span className="mt-2.5 block text-xs leading-relaxed text-muted">{report.description}</span>
                </button>
              );
            })}
          </div>

          <div className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink">Report options</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">Filters apply to when the record was created. Leave the dates empty to export everything.</p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Input
                id="report-from"
                type="date"
                label="From date (optional)"
                value={from}
                max={to || undefined}
                onChange={(e) => { setFrom(e.target.value); setError(''); }}
              />
              <Input
                id="report-to"
                type="date"
                label="To date (optional)"
                value={to}
                min={from || undefined}
                onChange={(e) => { setTo(e.target.value); setError(''); }}
              />
              {type === 'users' ? (
                <div className="sm:col-span-2">
                  <Select id="report-role" label="Role (optional)" value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="">All roles</option>
                    <option value="donor">Donors</option>
                    <option value="welfare">Welfare organizations</option>
                    <option value="admin">Admins</option>
                  </Select>
                </div>
              ) : null}
            </div>

            <div className="mt-4">
              <DialogError message={error} />
            </div>

            {lastExport && !error ? (
              <p className="mt-1 flex items-center gap-2 rounded-xl border border-emerald-100 bg-mint/60 px-3.5 py-2.5 text-sm font-medium text-softemerald" role="status">
                <Icon icon={faCircleCheck} className="h-4 w-4 shrink-0" />
                {lastExport} CSV downloaded. Check your downloads folder.
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-5">
              <Button onClick={handleDownload} loading={downloading}>
                {!downloading ? <Icon icon={faDownload} className="h-4 w-4" /> : null}
                {downloading ? 'Preparing CSV…' : `Download ${active.label.toLowerCase()} CSV`}
              </Button>
              <Button variant="outline" onClick={() => { setFrom(todayISO(-30)); setTo(todayISO()); setError(''); }} disabled={downloading}>
                Last 30 days
              </Button>
              <Button variant="ghost" onClick={() => { setFrom(''); setTo(''); setRole(''); setError(''); }} disabled={downloading}>
                Clear options
              </Button>
            </div>
          </div>
        </div>

        <aside className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink">What is in this export?</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{active.description}</p>

          <ul className="mt-5 space-y-2.5 text-[13px] leading-relaxed text-ink/85">
            {EXPORT_FACTS.map((fact) => (
              <li key={fact} className="flex items-start gap-2.5">
                <Icon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-fresh" />
                <span>{fact}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-line bg-soft/60 p-4 text-[13px] leading-relaxed text-muted">
            <Icon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
            <p>
              <strong className="font-semibold text-ink">Privacy note:</strong> exports can contain contact details of donors and
              organizations. Share them only with people who are allowed to see them.
            </p>
          </div>
        </aside>
      </div>
      <AbuseReportsPanel className="mt-6" />
    </div>
  );
}
