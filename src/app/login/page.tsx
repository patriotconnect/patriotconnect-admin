'use client';

import { signIn } from 'next-auth/react';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40">
      <div className="w-full max-w-sm rounded-lg border border-border bg-background p-8 shadow-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">PatriotConnect Admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Melde dich mit deinem PatriotConnect-Konto an.
          </p>
        </div>
        <button
          onClick={() => signIn('patriotconnect', { callbackUrl: '/dashboard' })}
          className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Mit PatriotConnect anmelden
        </button>
      </div>
    </div>
  );
}
