import { usePageMeta } from '../usePageMeta';
import ProfilePageClient from '../components/ProfilePageClient';

export default function ProfilePage() {
  usePageMeta(
    'My Profile',
    'Manage your account, orders, returns, addresses and security.',
  );
  return <ProfilePageClient />;
}
