'use client';

import { useState } from 'react';
import { faCircleCheck, faPeopleCarryBox, faPhone, faRotateRight, faTruckFast } from '@fortawesome/free-solid-svg-icons';
import { apiFetch } from '@/utils/api';
import Icon from '@/components/ui/Icon';
import Button from '@/components/ui/Button';
import { Select } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/Toast';
import { normalizeVolunteer, pick } from '@/components/volunteer/ops';

/**
 * Assign an approved volunteer to an accepted request.
 * Contract: POST /api/welfare/assignments { requestId, volunteerId }.
 * The volunteers list is fetched once by the parent page and passed in.
 */
export default function AssignVolunteer({ request, volunteers = [], loading, error, onReload, onAssigned }) {
  const toast = useToast();
  const [volunteerId, setVolunteerId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [localError, setLocalError] = useState('');

  const approved = volunteers.map(normalizeVolunteer).filter((v) => ['approved', 'active'].includes(v.status));
  const currentRaw =
    request.assignment?.volunteer || request.volunteerAssignment?.volunteer || request.assignedVolunteer || null;
  const current = currentRaw ? normalizeVolunteer(currentRaw) : null;
  const currentStatus = pick(request, 'assignment.status', 'volunteerAssignment.status');

  async function assign() {
    if (assigning) return;
    if (!volunteerId) {
      setLocalError('Choose an approved volunteer first.');
      return;
    }
    setAssigning(true);
    setLocalError('');
    try {
      const res = await apiFetch('/api/welfare/assignments', {
        method: 'POST',
        body: { requestId: request._id, volunteerId },
      });
      const chosen = approved.find((v) => v.id === volunteerId);
      toast.success(
        'Volunteer assigned',
        res.message || `${chosen?.name || 'The volunteer'} was assigned to collect "${request.donation?.title || 'this donation'}".`
      );
      setVolunteerId('');
      onAssigned?.();
    } catch (err) {
      const message = err.fields ? Object.values(err.fields)[0] : err.message;
      setLocalError(message);
      toast.error('Could not assign volunteer', message);
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div className="border-t border-line bg-mint/40 px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-graphite text-softemerald shadow-soft">
          <Icon icon={faPeopleCarryBox} className="h-4 w-4" />
        </span>
        <h4 className="text-sm font-bold text-ink">Volunteer pickup</h4>
        {current ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-2.5 py-1 text-[11px] font-bold text-white">
            <Icon icon={faCircleCheck} className="h-3 w-3" />
            {current.name}
            {currentStatus ? ` · ${String(currentStatus).replaceAll('_', ' ')}` : ''}
          </span>
        ) : (
          <span className="text-xs text-muted">Assign an approved volunteer to collect this donation.</span>
        )}
        {current?.phone ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
            <Icon icon={faPhone} className="h-3 w-3 text-emerald" />
            {current.phone}
          </span>
        ) : null}
      </div>

      {loading ? (
        <p className="mt-3 text-[13px] text-muted" role="status">
          Loading approved volunteers…
        </p>
      ) : error ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-[13px] font-medium text-danger" role="alert">
            {error}
          </p>
          <Button variant="outline" size="sm" className="min-h-10" onClick={onReload}>
            <Icon icon={faRotateRight} className="h-3.5 w-3.5" />
            Try again
          </Button>
        </div>
      ) : approved.length === 0 ? (
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          No approved volunteers are available yet. Once an admin approves a volunteer, they appear here for assignment.
        </p>
      ) : (
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <Select
              id={`assign-volunteer-${request._id}`}
              aria-label={`Choose a volunteer for ${request.donation?.title || 'this donation'}`}
              value={volunteerId}
              onChange={(event) => {
                setVolunteerId(event.target.value);
                setLocalError('');
              }}
              disabled={assigning}
              error={localError || undefined}
            >
              <option value="">{current ? 'Choose a different volunteer…' : 'Choose an approved volunteer…'}</option>
              {approved.map((volunteer) => (
                <option key={volunteer.id} value={volunteer.id}>
                  {volunteer.name}
                  {volunteer.area ? ` · ${volunteer.area}` : ''}
                  {volunteer.vehicleType ? ` · ${volunteer.vehicleType}` : ''}
                  {volunteer.activeTasks ? ` · ${volunteer.activeTasks} active task${volunteer.activeTasks === 1 ? '' : 's'}` : ''}
                </option>
              ))}
            </Select>
          </div>
          <Button className="min-h-11 shrink-0" onClick={assign} loading={assigning} disabled={assigning || !volunteerId} aria-busy={assigning}>
            {!assigning ? <Icon icon={faTruckFast} className="h-4 w-4" /> : null}
            {assigning ? 'Assigning…' : current ? 'Reassign volunteer' : 'Assign volunteer'}
          </Button>
        </div>
      )}
    </div>
  );
}
