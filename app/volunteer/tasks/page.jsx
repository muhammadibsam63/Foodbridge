'use client';

import { useMemo, useState } from 'react';
import { faClockRotateLeft, faRotateRight, faTruckFast } from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Tabs from '@/components/ui/Tabs';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { SearchBar } from '@/components/ui/primitives';
import {
  TaskCard,
  asArray,
  assignmentMeta,
  isActiveTask,
  normalizeTask,
  useTaskAdvance,
} from '@/components/volunteer/ops';

export default function VolunteerTasksPage() {
  const { data, loading, error, reload } = useFetch('/api/volunteer/tasks');
  const { busyId, advance } = useTaskAdvance(reload);
  const [tab, setTab] = useState('active');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const tasks = useMemo(() => asArray(data, ['tasks', 'assignments']).map(normalizeTask), [data]);
  const active = tasks.filter(isActiveTask);
  const delivered = tasks.filter((t) => ['delivered', 'completed'].includes(t.status));

  const visible = (tab === 'active' ? active : tab === 'delivered' ? delivered : tasks).filter((task) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [task.title, task.orgName, task.donorName, task.pickupArea, assignmentMeta(task.status).label]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  async function refresh() {
    setRefreshing(true);
    try {
      await reload({ silent: true });
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Volunteer tasks"
        title="My tasks"
        description="Accept a task, then update each step: on the way, arrived, collected and delivered. The organization sees your progress."
      >
        <Button variant="outline" className="min-h-11" onClick={refresh} loading={refreshing}>
          {!refreshing ? <Icon icon={faRotateRight} className="h-4 w-4" /> : null}
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </Button>
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={[
            { value: 'active', label: 'Active', count: active.length },
            { value: 'delivered', label: 'Delivered', count: delivered.length },
            { value: 'all', label: 'All tasks', count: tasks.length },
          ]}
          value={tab}
          onChange={setTab}
          className="w-full sm:w-fit"
        />
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search tasks, areas, organizations…"
          label="Search tasks"
          className="w-full sm:max-w-xs"
        />
      </div>

      {loading ? (
        <TableSkeleton rows={3} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={faTruckFast}
          title={
            search
              ? 'No tasks match your search'
              : tab === 'active'
                ? 'No active tasks'
                : tab === 'delivered'
                  ? 'No deliveries yet'
                  : 'No tasks assigned yet'
          }
          description={
            search
              ? 'Try a different food name, area or organization.'
              : 'When a welfare organization assigns you a pickup, the task appears here with collection and delivery details.'
          }
          action={
            search ? (
              <Button variant="outline" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : (
              <Button href="/volunteer/history" variant="outline">
                <Icon icon={faClockRotateLeft} className="h-4 w-4" />
                View history
              </Button>
            )
          }
        />
      ) : (
        <Stagger depKey={`${tab}-${search}`} className="space-y-5">
          {visible.map((task) => (
            <TaskCard key={task.id} task={task} busyId={busyId} onAdvance={advance} />
          ))}
        </Stagger>
      )}
    </div>
  );
}
