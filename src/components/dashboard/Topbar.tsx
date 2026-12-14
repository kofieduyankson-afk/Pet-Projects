
"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Plus, Search, LogOut } from "lucide-react";

const pageNames: Record<string, string> = {
  "/": "Overview",
  "/projects": "Projects",
  "/people": "People",
  "/relationships": "Relationships",
  "/activity": "Activity log",
  "/archive": "Evidence archive",
  "/settings": "Settings",
};

function TopbarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const pageName = pageNames[pathname] ?? "Workspace";

  function handleSearch() {
    if (!search.trim()) return;

    router.push(`/search?q=${encodeURIComponent(search.trim())}`);
  }

  async function handleSignOut() {
    setSigningOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to sign out.");
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("[SIGN_OUT]", error);
      setSigningOut(false);
    }
  }

  return (
    <header className="flex min-h-16 items-center justify-between gap-4 border-b border-gray-200 bg-white px-6">
      <div className="text-sm">
        <span className="text-gray-500">Workspace / </span>
        <span className="font-medium">{pageName}</span>
      </div>

      <div className="flex items-center gap-3">
        {/* <form
          onSubmit={(event) => {
            event.preventDefault();
            handleSearch();
          }}
          className="flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2"
        >
          <Search size={16} className="text-gray-500" />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search..."
            className="w-40 bg-transparent text-sm outline-none"
          />
        </form> */}

        {/* <button
          type="button"
          aria-label="Notifications"
          className="rounded-md border border-gray-200 p-2"
        >
          <Bell size={17} />
        </button> */}

        <button
          type="button"
          onClick={() => router.push("/projects/new")}
          className="flex items-center gap-2 rounded-md bg-gray-900 px-3 py-2 text-sm text-white"
        >
          <Plus size={16} />
          New project
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex items-center gap-2 rounded-md border border-red-200 px-3 py-2 text-sm text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <LogOut size={16} />
          {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </header>
  );
}

export default function Topbar() {
  return (
    <Suspense
      fallback={<div className="h-16 border-b border-gray-200 bg-white" />}
    >
      <TopbarContent />
    </Suspense>
  );
}
