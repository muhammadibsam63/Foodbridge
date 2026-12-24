'use client';

import {
  faBell,
  faCircleCheck,
  faClockRotateLeft,
  faHandHoldingHeart,
  faTruckFast,
  faUserPen,
} from '@fortawesome/free-solid-svg-icons';
import { useFetch } from '@/hooks/useFetch';
import Icon from '@/components/ui/Icon';
import PageHeader from '@/components/dashboard/PageHeader';
import GamificationPanel from '@/components/dashboard/GamificationPanel';
import StatCard from '@/components/dashboard/StatCard';
import Stagger from '@/components/dashboard/Stagger';
import { ErrorCard, QuickAction, SectionCard, ViewAllLink } from '@/components/dashboard/blocks';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { TableSkeleton } from '@/components/ui/Skeleton';
import {
  TaskCard,
  asArray,
  isActiveTask,
  normalizeTask,
  num,
  pick,
  useTaskAdvance,
} from '@/components/volunteer/ops';

export default function VolunteerOverviewPage() {
  const { data, loading, error, reload } = useFetch('/api/volunteer/tasks');
  const { busyId, advance } = useTaskAdvance(reload);

  const tasks = asArray(data, ['tasks', 'assignments']).map(normalizeTask);
  const active = tasks.filter(isActiveTask);
  const delivered = tasks.filter((t) => ['delivered', 'completed'].includes(t.status));
  const stats = data?.stats || data?.summary || {};
  const activeCount = num(pick(stats, 'activeTasks', 'active', 'openTasks'), active.length);
  const deliveredCount = num(pick(stats, 'deliveredTasks', 'delivered', 'completedTasks', 'completed'), delivered.length);
  const totalCount = num(pick(stats, 'totalTasks', 'total'), tasks.length);
  const nextTask = active[0] || null;

  return (
    <div>
      <PageHeader
        eyebrow="Volunteer portal"
        title="Volunteer overview"
        description="Your pickup and delivery tasks from verified welfare organizations. Update each step so everyone can follow the food."
      >
        <Button href="/volunteer/tasks" className="min-h-11">
          <Icon icon={faTruckFast} className="h-4 w-4" />
          Open my tasks
        </Button>
      </PageHeader>

      {loading ? (
        <TableSkeleton rows={4} cols={3} />
      ) : error ? (
        <ErrorCard message={error} onRetry={() => reload()} />
      ) : (
        <>
          <Stagger className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Active tasks"
              value={activeCount}
              icon={faTruckFast}
              tone={activeCount > 0 ? 'amber' : 'mint'}
              hint="Assigned, accepted or on the way"
              href="/volunteer/tasks"
            />
            <StatCard
              label="Deliveries completed"
              value={deliveredCount}
              icon={faCircleCheck}
              tone="forest"
              hint="Food delivered to organizations"
              href="/volunteer/history"
            />
            <StatCard
              label="Total tasks"
              value={totalCount}
              icon={faHandHoldingHeart}
              tone="white"
              hint="Every task assigned to you"
              href="/volunteer/history"
            />
          </Stagger>

          <GamificationPanel data={{ ...data, points: stats.points ?? data?.points }} title="Your recognition" className="mb-6" />

          <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
            <SectionCard
              icon={faTruckFast}
              title="Next task"
              description="Your most recent active pickup or delivery."
              action={<ViewAllLink href="/volunteer/tasks" label="All tasks" />}
              bodyClassName="p-0 sm:p-0"
            >
              {nextTask ? (
                <div className="p-4 sm:p-5">
                  <TaskCard task={nextTask} busyId={busyId} onAdvance={advance} />
                </div>
              ) : (
                <div className="p-5 sm:p-6">
                  <EmptyState
                    icon={faHandHoldingHeart}
                    title="No active tasks right now"
                    description="When a welfare organization assigns you a pickup, it appears here with the donor address, delivery details and step-by-step status buttons."
                    action={
                      <Button href="/volunteer/history" variant="outline">
                        <Icon icon={faClockRotateLeft} className="h-4 w-4" />
                        View delivery history
                      </Button>
                    }
                  />
                </div>
              )}
            </SectionCard>

            <div className="space-y-4">
              <QuickAction href="/volunteer/tasks" icon={faTruckFast} title="My tasks" description="Accept, collect and deliver" tone="forest" />
              <QuickAction href="/volunteer/history" icon={faClockRotateLeft} title="Delivery history" description="Completed and closed tasks" tone="mint" />
              <QuickAction href="/volunteer/notifications" icon={faBell} title="Notifications" description="Assignments and account updates" tone="amber" />
              <QuickAction href="/volunteer/profile" icon={faUserPen} title="Edit profile" description="Phone, area, vehicle and availability" tone="white" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
