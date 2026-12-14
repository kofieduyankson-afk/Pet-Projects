
"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "@/contexts/ThemeContext";

export default function AppShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ThemeProvider>
      {children}
    </ThemeProvider>
  );
}
