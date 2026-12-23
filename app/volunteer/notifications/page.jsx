import PageHeader from '@/components/dashboard/PageHeader';
import NotificationsList from '@/components/dashboard/NotificationsList';

export default function VolunteerNotificationsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Notifications"
        title="Notifications"
        description="New task assignments, pickup updates and account messages."
      />
      <NotificationsList />
    </div>
  );
}
