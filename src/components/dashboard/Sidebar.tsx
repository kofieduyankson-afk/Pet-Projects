
"use client";
import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Archive,
  FolderKanban,
  LayoutDashboard,
  Network,
  Settings2,
  Users,
} from "lucide-react";

const navigation = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "People", href: "/people", icon: Users },
  { label: "Relationships", href: "/relationships", icon: Network },
  { label: "Activity log", href: "/activity", icon: Activity },
];

function SidebarContent() {
  const pathname = usePathname();

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-gray-200 bg-white p-4">
      {/* Application */}
      <div className="mb-8">
        <Link href="/" className="text-xl font-semibold">
          Crumpet
        </Link>
        <p className="text-xs text-gray-500">Track and manage your projects</p>
        {/* <p className="text-xs text-gray-500">Gist proffesionally</p> */}
      </div>

      {/* Workspace */}
      <div className="mb-8">
        <p className="mb-2 text-xs font-medium text-gray-500">
          WORKSPACE
        </p>

        <button className="w-full rounded-md border border-gray-200 p-3 text-left text-sm">
          My workspace
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="space-y-1">
        {navigation.map(({ label, href, icon: Icon }) => {
          const isActive = pathname === href;

          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm ${
                isActive
                  ? "bg-gray-100 font-medium text-gray-900"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Additional Navigation */}
      <div className="mt-8">
        {/* <p className="mb-2 text-xs font-medium text-gray-500">
          OTHER
        </p> */}

        <Link
          href="/archive"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
        >
          <Archive size={17} />
          Evidence archive
        </Link>

        <Link
          href="/archive"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
        >
          <Settings2 size={17} />
          Settings
        </Link>
      </div>

      {/* User */}
      <div className="mt-auto border-t border-gray-200 pt-4">
        <div className="text-sm font-medium">Account</div>
        <p className="text-xs text-gray-500">
          Signed-in user
        </p>
      </div>
    </aside>
  );
}
export default function Sidebar() {
  return (
    <Suspense fallback={<aside className="w-64 shrink-0 border-r border-gray-200 bg-white" />}>
      <SidebarContent />
    </Suspense>
  );
}