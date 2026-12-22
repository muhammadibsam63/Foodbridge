import PageHeader from '@/components/dashboard/PageHeader';
import NotificationsList from '@/components/dashboard/NotificationsList';

export default function DonorNotificationsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Notifications"
        title="Notifications"
        description="Request updates, pickup codes, verification results and account messages."
      />
      <NotificationsList />
    </div>
  );
}
