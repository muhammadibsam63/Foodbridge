'use client';

import { useState } from 'react';
import { AlertCircle, Building2, ClipboardList, Download, FileText, Users } from 'lucide-react';
import { downloadFile } from '@/utils/api';
import PageHeader from '@/components/dashboard/PageHeader';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/utils/cn';

const REPORTS = [
  { value: 'donations', label: 'Donations', icon: FileText, description: 'Every donation with category, status, quantity, storage, pickup area, preparation and pickup times, donor, accepting organization, and lifecycle timestamps.' },
  { value: 'organizations', label: 'Welfare organizations', icon: Building2, description: 'Organizations with registration number, contact person, area, daily capacity, verification status and note, completed pickups and review dates.' },
  { value: 'requests', label: 'Donation requests', icon: ClipboardList, description: 'Requests with donation, organization, requested quantity, status, pickup contact, lifecycle timestamps and response notes.' },
  { value: 'users', label: 'Users', icon: Users, description: 'Accounts with role, status, email verification, suspension reason, creation date and last login. Optionally filtered by role.' },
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
        title="Reports &amp; CSV export"
        description="Export live data from the FoodBridge database as CSV, ready for spreadsheets, funder reports or impact reviews. Every export is recorded in the activity log."
      />

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {REPORTS.map((report) => {
              const Icon = report.icon;
              const selected = type === report.value;
              return (
                <button
                  key={report.value}
                  type="button"
                  onClick={() => { setType(report.value); setError(''); }}
                  aria-pressed={selected}
                  className={cn('card p-4 text-left transition', selected ? 'border-emerald ring-2 ring-emerald/15' : 'hover:border-emerald/40')}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl', selected ? 'bg-forest text-white' : 'bg-mint text-forest')}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-bold text-ink">{report.label}</span>
                  </span>
                  <span className="mt-2 block text-xs leading-relaxed text-muted">{report.description}</span>
                </button>
              );
            })}
          </div>

          <div className="card p-6">
            <h2 className="font-display text-lg font-bold text-ink">Report options</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">Filters apply to when the record was created. Leave the dates empty to export everything.</p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="report-from" className="field-label">From date <span className="font-normal text-muted">(optional)</span></label>
                <input id="report-from" type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setError(''); }} className="field-input" />
              </div>
              <div>
                <label htmlFor="report-to" className="field-label">To date <span className="font-normal text-muted">(optional)</span></label>
                <input id="report-to" type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setError(''); }} className="field-input" />
              </div>
              {type === 'users' ? (
                <div className="sm:col-span-2">
                  <label htmlFor="report-role" className="field-label">Role <span className="font-normal text-muted">(optional)</span></label>
                  <select id="report-role" value={role} onChange={(e) => setRole(e.target.value)} className="field-input">
                    <option value="">All roles</option>
                    <option value="donor">Donors</option>
                    <option value="welfare">Welfare organizations</option>
                    <option value="admin">Admins</option>
                  </select>
                </div>
              ) : null}
            </div>

            {error ? (
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-[#F7CCCC] bg-[#FDECEC] px-3.5 py-3 text-sm text-[#B42E2E]" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {error}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-5">
              <Button onClick={handleDownload} loading={downloading}>
                {!downloading ? <Download className="h-4 w-4" aria-hidden="true" /> : null}
                Download {active.label.toLowerCase()} CSV
              </Button>
              <Button variant="outline" onClick={() => { setFrom(todayISO(-30)); setTo(todayISO()); setError(''); }}>Last 30 days</Button>
              <Button variant="ghost" onClick={() => { setFrom(''); setTo(''); setRole(''); setError(''); }}>Clear options</Button>
            </div>
          </div>
        </div>

        <aside className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink">What is in this export?</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{active.description}</p>

          <ul className="mt-5 space-y-2.5 text-[13px] leading-relaxed text-ink/85">
            <li className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" aria-hidden="true" />UTF-8 CSV with a header row; opens in Excel, Google Sheets and Numbers.</li>
            <li className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" aria-hidden="true" />Up to 5,000 most recent matching records, newest first.</li>
            <li className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" aria-hidden="true" />Dates are exported in ISO 8601 (UTC) format so they sort correctly.</li>
            <li className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" aria-hidden="true" />The file name includes the report type and export date.</li>
          </ul>

          <div className="mt-5 rounded-2xl border border-line bg-canvas p-4 text-[13px] leading-relaxed text-muted">
            <strong className="font-semibold text-ink">Privacy note:</strong> exports can contain contact details of donors and
            organizations. Share them only with people who are allowed to see them.
          </div>
        </aside>
      </div>
    </div>
  );
}
