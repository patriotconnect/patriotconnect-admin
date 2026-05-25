import { auth } from '../../../../auth';
import { ContactsManagement } from '@/components/admin/ContactsManagement';

export const metadata = {
  title: 'Kontaktverwaltung — PatriotConnect Admin',
};

export default async function ContactsPage() {
  const session = await auth();
  const accessToken = session?.accessToken ?? '';

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Kontaktverwaltung</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kontaktanfragen, Spam-Reports und gesperrte Kontakte verwalten.
        </p>
      </div>
      <ContactsManagement accessToken={accessToken} />
    </div>
  );
}
