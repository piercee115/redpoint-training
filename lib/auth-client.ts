import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

export const signIn = authClient.signIn;
export const signUp = authClient.signUp;
export const signOut = authClient.signOut;
export const useSession = authClient.useSession;

export const forgetPassword = (authClient as any).forgetPassword as (options: {
  email: string;
  redirectTo?: string;
}) => Promise<{ data?: any; error?: { message?: string } }>;

export const resetPassword = (authClient as any).resetPassword as (options: {
  newPassword: string;
  token?: string;
}) => Promise<{ data?: any; error?: { message?: string } }>;
