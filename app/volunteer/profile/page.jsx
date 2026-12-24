'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  faCircleCheck,
  faEnvelope,
  faFloppyDisk,
  faLocationDot,
  faPhone,
  faShieldHalved,
  faTruckFast,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import { apiFetch } from '@/utils/api';
import { AREA_NAMES, VEHICLE_TYPES } from '@/lib/constants';
import { formatDate, initials } from '@/utils/format';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, FormAlert, SectionCard } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Input, Select, Textarea } from '@/components/ui/primitives';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import ChangePasswordCard from '@/components/forms/ChangePasswordCard';
import { VolunteerBadge, normalizeVolunteer, pick } from '@/components/volunteer/ops';

export default function VolunteerProfilePage() {
  const toast = useToast();
  const router = useRouter();
  const { data, loading, error, reload } = useFetch('/api/auth/me');
  const [form, setForm] = useState({ name: '', phone: '', area: '', vehicleType: '', availability: '', bio: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const user = data?.user || null;
  const volunteer = user ? normalizeVolunteer(user) : null;

  useEffect(() => {
    if (!user) return;
    const profile = user.volunteerProfile || user.profile || {};
    setForm({
      name: user.name || '',
      phone: pick(profile, 'phone') || user.phone || '',
      area: pick(profile, 'area') || user.area || '',
      vehicleType: pick(profile, 'vehicleType', 'vehicle') || user.vehicleType || '',
      availability: pick(profile, 'availability') || user.availability || '',
      bio: pick(profile, 'bio') || user.bio || '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  function set(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setFormError('');
    if (form.name.trim().length < 2) {
      setFormError('Enter your full name.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch('/api/volunteer/profile', { method: 'PATCH', body: form });
      toast.success('Profile saved', res.message || 'Your volunteer profile was updated.');
      reload({ silent: true });
      router.refresh();
    } catch (err) {
      const message = err.fields ? Object.values(err.fields)[0] : err.message;
      setFormError(message);
      toast.error('Could not save profile', message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Profile settings" title="Edit Profile" description="Keep your contact details, area and availability up to date." />
        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="card space-y-4 p-6">
            <Skeleton className="h-14 w-2/3" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <div className="card h-64 p-6">
            <Skeleton className="h-full w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div>
        <PageHeader eyebrow="Profile settings" title="Edit Profile" />
        <ErrorCard message={error || 'Volunteer account not found.'} onRetry={() => reload()} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Profile settings"
        title="Edit Profile"
        description="Welfare organizations use these details to assign pickups near you and contact you during a task."
      />

      <Stagger className="grid items-start gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <SectionCard icon={faUser} title="Volunteer details" description="Your name, contact number, area and transport.">
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-soft/60 px-4 py-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint text-sm font-bold text-softemerald">
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <VolunteerBadge status={volunteer.status} />
            {user.createdAt ? <Badge tone="slate">Joined {formatDate(user.createdAt)}</Badge> : null}
          </div>

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <FormAlert message={formError} />
            <Input id="vol-name" label="Full name" icon={faUser} value={form.name} onChange={set('name')} disabled={saving} autoComplete="name" placeholder="Enter your full name" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input id="vol-phone" label="Mobile number" icon={faPhone} value={form.phone} onChange={set('phone')} disabled={saving} inputMode="tel" autoComplete="tel" placeholder="e.g. 0300 1234567" />
              <Select id="vol-area" label="Area in Karachi" value={form.area} onChange={set('area')} disabled={saving}>
                <option value="">Select your area</option>
                {AREA_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select id="vol-vehicle" label="Transport" value={form.vehicleType} onChange={set('vehicleType')} disabled={saving}>
                <option value="">Select transport</option>
                {VEHICLE_TYPES.map((vehicle) => (
                  <option key={vehicle} value={vehicle}>
                    {vehicle}
                  </option>
                ))}
                <option value="On foot">On foot</option>
              </Select>
              <Input
                id="vol-availability"
                label="Availability"
                icon={faTruckFast}
                value={form.availability}
                onChange={set('availability')}
                disabled={saving}
                placeholder="e.g. Weekdays after 5 pm"
                hint="When organizations can assign you tasks."
              />
            </div>
            <Textarea
              id="vol-bio"
              label="About you (optional)"
              rows={3}
              maxLength={400}
              value={form.bio}
              onChange={set('bio')}
              disabled={saving}
              className="resize-none"
              placeholder="Areas you know well, languages, or anything that helps organizations plan pickups."
            />
            <Button type="submit" className="min-h-12 w-full sm:w-auto" loading={saving} disabled={saving} aria-busy={saving}>
              {!saving ? <Icon icon={faFloppyDisk} className="h-4 w-4" /> : null}
              {saving ? 'Saving profile…' : 'Save profile'}
            </Button>
          </form>
        </SectionCard>

        <div className="space-y-6">
          <SectionCard icon={faShieldHalved} title="Account status" description="Your approval and sign-in details.">
            <ul className="space-y-3 text-sm">
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted">
                  <Icon icon={faShieldHalved} className="h-4 w-4 text-emerald" /> Volunteer approval
                </span>
                <VolunteerBadge status={volunteer.status} />
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted">
                  <Icon icon={faEnvelope} className="h-4 w-4 text-emerald" /> Email
                </span>
                <span className="min-w-0 truncate font-semibold text-ink">{user.email}</span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted">
                  <Icon icon={faCircleCheck} className="h-4 w-4 text-emerald" /> Email verified
                </span>
                <Badge tone={user.emailVerified ? 'green' : 'amber'}>{user.emailVerified ? 'Verified' : 'Not verified'}</Badge>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted">
                  <Icon icon={faLocationDot} className="h-4 w-4 text-emerald" /> Area
                </span>
                <span className="font-semibold text-ink">{form.area || 'Not set'}</span>
              </li>
            </ul>
            {volunteer.status === 'pending' ? (
              <p className="mt-4 rounded-2xl border border-[#5A4A2A] bg-[#2E2A1E] px-4 py-3 text-[13px] leading-relaxed text-[#D9B878]">
                Your volunteer account is waiting for admin approval. Organizations can assign you tasks after approval.
              </p>
            ) : null}
          </SectionCard>
          <ChangePasswordCard />
        </div>
      </Stagger>
    </div>
  );
}
