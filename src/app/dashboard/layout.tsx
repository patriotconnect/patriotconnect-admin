import { redirect } from 'next/navigation';
import { auth } from '../../../auth';
import Link from 'next/link';
import { MessageSquare, Users, LayoutDashboard, LogOut, Building2 } from 'lucide-react';

const navItems = [
  {
    label: 'Übersicht',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    group: 'Chat',
    items: [
      { label: 'Moderation', href: '/dashboard/moderation', icon: MessageSquare },
      { label: 'Kontaktverwaltung', href: '/dashboard/contacts', icon: Users },
      { label: 'Workspaces', href: '/dashboard/workspaces', icon: Building2 },
    ],
  },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-border bg-muted/40">
        {/* Header */}
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground text-xs font-bold">
            PC
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Admin-Dashboard</p>
            <p className="truncate text-xs text-muted-foreground">{session.user.name}</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-2">
          {navItems.map((item) => {
            if ('href' in item) {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            }
            return (
              <div key={item.group} className="mb-2 mt-4">
                <p className="mb-1 px-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {item.group}
                </p>
                {item.items.map((sub) => {
                  const Icon = sub.icon;
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <Icon className="h-4 w-4" />
                      {sub.label}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-border p-2">
          <form action="/api/auth/signout" method="POST">
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <LogOut className="h-4 w-4" />
              Abmelden
            </button>
          </form>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto p-6">{children}</main>
    </div>
  );
}
