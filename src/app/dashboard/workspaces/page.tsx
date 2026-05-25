import { auth } from '../../../../auth';
import { WorkspaceManagement } from '@/components/admin/WorkspaceManagement';

export const metadata = {
  title: 'Workspace-Management — PatriotConnect Admin',
};

export default async function WorkspacesPage() {
  const session = await auth();
  const accessToken = session?.accessToken ?? '';

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Workspace-Management</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Workspaces und Channels erstellen, bearbeiten und verwalten.
        </p>
      </div>
      <WorkspaceManagement accessToken={accessToken} />
    </div>
  );
}
