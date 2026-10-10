import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

export const signIn = authClient.signIn;
export const signUp = authClient.signUp;
export const signOut = authClient.signOut;
export const useSession = authClient.useSession;

// In Better Auth, the server endpoint is /request-password-reset
export const requestPasswordReset = (authClient as any).requestPasswordReset as (options: {
  email: string;
  redirectTo?: string;
}) => Promise<{ data?: any; error?: { message?: string; status?: number } }>;

// Alias for convenience / backward-compatibility
export const forgetPassword = requestPasswordReset;

export const resetPassword = (authClient as any).resetPassword as (options: {
  newPassword: string;
  token?: string;
}) => Promise<{ data?: any; error?: { message?: string; status?: number } }>;
