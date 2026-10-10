import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { DashboardShell } from "@/components/dashboard-shell";
import { AuthModalProvider } from "@/components/auth-modal-provider";
import { InactivityProvider } from "@/components/inactivity-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Redpoint Staff Knowledge Base | Training & Support",
  description: "Internal support and quick reference guide for staff transitioning to Redpoint software.",
};

import { getAllModules, getGroupedModules, getStaffTrackGroups } from "@/lib/modules";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const groups = getGroupedModules();
  const staffTrackGroups = getStaffTrackGroups();
  const allCount = getAllModules().length;

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
      suppressHydrationWarning
    >
      <body
        className="min-h-full flex flex-col bg-black text-zinc-100 selection:bg-red-500/20 selection:text-red-200"
        suppressHydrationWarning
      >
        <AuthModalProvider>
          <InactivityProvider>
            <DashboardShell
              initialGroups={groups}
              initialStaffTrackGroups={staffTrackGroups}
              initialCount={allCount}
            >
              {children}
            </DashboardShell>
          </InactivityProvider>
        </AuthModalProvider>
      </body>
    </html>
  );
}
