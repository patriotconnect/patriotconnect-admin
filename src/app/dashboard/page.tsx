import Link from 'next/link';
import { MessageSquare, Users, Building2 } from 'lucide-react';

const overviewCards = [
  {
    title: 'Chat Moderation',
    description: 'Nachrichten moderieren, Nutzer sperren, Channels konfigurieren',
    href: '/dashboard/moderation',
    icon: MessageSquare,
  },
  {
    title: 'Kontaktverwaltung',
    description: 'Kontaktanfragen, Spam-Reports und gesperrte Kontakte verwalten',
    href: '/dashboard/contacts',
    icon: Users,
  },
  {
    title: 'Workspace-Management',
    description: 'Workspaces und Channels erstellen, bearbeiten und deaktivieren',
    href: '/dashboard/workspaces',
    icon: Building2,
  },
];

export default function DashboardPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Übersicht</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Willkommen im PatriotConnect Admin-Dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {overviewCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group flex flex-col gap-3 rounded-lg border border-border p-5 transition-colors hover:bg-muted/50"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-semibold group-hover:text-primary">{card.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{card.description}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
