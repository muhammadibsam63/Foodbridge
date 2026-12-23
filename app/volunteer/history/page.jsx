'use client';

import { useMemo, useState } from 'react';
import { faCircleCheck, faClockRotateLeft, faTruckFast } from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import StatCard from '@/components/dashboard/StatCard';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { TaskCard, asArray, isActiveTask, normalizeTask } from '@/components/volunteer/ops';

export default function VolunteerHistoryPage() {
  const { data, loading, error, reload } = useFetch('/api/volunteer/tasks');
  const [showAll, setShowAll] = useState(false);

  const tasks = useMemo(() => asArray(data, ['tasks', 'assignments']).map(normalizeTask), [data]);
  const closed = tasks.filter((t) => !isActiveTask(t));
  const delivered = closed.filter((t) => ['delivered', 'completed'].includes(t.status));
  const visible = showAll ? closed : closed.slice(0, 10);

  return (
    <div>
      <PageHeader
        eyebrow="Delivery history"
        title="Delivery history"
        description="Completed deliveries and closed tasks assigned to you."
      >
        <Button href="/volunteer/tasks" variant="outline" className="min-h-11">
          <Icon icon={faTruckFast} className="h-4 w-4" />
          Open active tasks
        </Button>
      </PageHeader>

      {loading ? (
        <TableSkeleton rows={3} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : (
        <>
          <Stagger className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard label="Deliveries completed" value={delivered.length} icon={faCircleCheck} tone="forest" hint="Food handed to welfare organizations" />
            <StatCard label="Closed tasks" value={closed.length} icon={faClockRotateLeft} tone="white" hint="Delivered, cancelled or declined" />
          </Stagger>

          {closed.length === 0 ? (
            <EmptyState
              icon={faClockRotateLeft}
              title="No completed tasks yet"
              description="After you deliver food and mark the task delivered, it is kept here as your delivery record."
              action={
                <Button href="/volunteer/tasks">
                  <Icon icon={faTruckFast} className="h-4 w-4" />
                  View my tasks
                </Button>
              }
            />
          ) : (
            <>
              <Stagger depKey={String(showAll)} className="space-y-5">
                {visible.map((task) => (
                  <TaskCard key={task.id} task={task} showAction={false} />
                ))}
              </Stagger>
              {closed.length > 10 ? (
                <div className="mt-6 text-center">
                  <Button variant="outline" className="min-h-11" onClick={() => setShowAll((v) => !v)}>
                    {showAll ? 'Show fewer tasks' : `Show all ${closed.length} tasks`}
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </>
      )}
    </div>
  );
}
