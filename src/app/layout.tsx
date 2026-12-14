
import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import AppShell from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "Crumpet | Project Intelligence",
  description:
    "A visual workspace for projects, people, tasks and relationships.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="ember">
    <body>
  <AppShell>
    {children}
  </AppShell>
</body>
    </html>
  );
}
