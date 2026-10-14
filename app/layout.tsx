import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { DashboardShell } from "@/components/dashboard-shell";
import { AuthModalProvider } from "@/components/auth-modal-provider";
import { InactivityProvider } from "@/components/inactivity-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { getAllModules, getGroupedModules, getStaffTrackGroups } from "@/lib/modules";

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
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var t = localStorage.getItem('redpoint-theme');
                  if (t === 'light') {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.classList.add('light');
                    document.documentElement.style.colorScheme = 'light';
                  } else {
                    document.documentElement.classList.add('dark');
                    document.documentElement.classList.remove('light');
                    document.documentElement.style.colorScheme = 'dark';
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className="min-h-full flex flex-col bg-slate-50 dark:bg-black text-zinc-900 dark:text-zinc-100 selection:bg-red-500/20 selection:text-red-500 dark:selection:text-red-200 transition-colors duration-150"
        suppressHydrationWarning
      >
        <ThemeProvider>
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
        </ThemeProvider>
      </body>
    </html>
  );
}
