import PageHeader from '@/components/dashboard/PageHeader';
import NotificationsList from '@/components/dashboard/NotificationsList';

export default function WelfareNotificationsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Notifications"
        title="Notifications"
        description="Request decisions, pickup alerts, verification updates and account messages."
      />
      <NotificationsList />
    </div>
  );
}
