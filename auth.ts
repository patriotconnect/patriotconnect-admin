import { createPatriotConnectAuth } from '@patriotconnect/auth';

declare module 'next-auth' {
  interface Session {
    accessToken?: string;
    refreshToken?: string;
    error?: string;
    expiresAt?: number;
    user: {
      id: string;
      usrId?: string;
      email: string;
      name: string;
      image?: string;
      roles?: string[];
      permissions?: string[];
    };
  }
}

export const { handlers, auth, signIn, signOut } = createPatriotConnectAuth({
  scopes: [
    'openid',
    'profile',
    'email',
    'offline_access',
    'view:user:own',
    'manage:chat:*',
  ],
});
