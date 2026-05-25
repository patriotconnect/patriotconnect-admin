import { auth } from '../../../../auth';
import { ModerationDashboard } from '@/components/admin/ModerationDashboard';

export const metadata = {
  title: 'Chat Moderation — PatriotConnect Admin',
};

export default async function ModerationPage() {
  const session = await auth();
  const accessToken = session?.accessToken ?? '';

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Chat Moderation</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Nachrichten moderieren, Nutzer sperren und Kanaleinstellungen verwalten.
        </p>
      </div>
      <ModerationDashboard accessToken={accessToken} />
    </div>
  );
}
