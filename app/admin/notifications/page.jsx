import PageHeader from '@/components/dashboard/PageHeader';
import NotificationsList from '@/components/dashboard/NotificationsList';

export default function AdminNotificationsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Notifications"
        title="Notifications"
        description="Verification requests, account updates and platform messages for administrators. Open a notification to jump straight to the related page."
      />
      <NotificationsList />
    </div>
  );
}
