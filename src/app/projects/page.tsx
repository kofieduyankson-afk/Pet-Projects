
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Plus, Search, FolderKanban, RefreshCw } from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Topbar from "@/components/dashboard/Topbar";

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
  members: number;
  updatedAt: string;
}

const statusStyles: Record<string, string> = {
  ACTIVE: "bg-blue-50 text-blue-700",
  PLANNING: "bg-yellow-50 text-yellow-700",
  COMPLETED: "bg-green-50 text-green-700",
  ON_HOLD: "bg-orange-50 text-orange-700",
  ARCHIVED: "bg-gray-100 text-gray-600",
};

function formatUpdatedAt(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown";

  const now = new Date();
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const updatedDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  const daysAgo = Math.floor(
    (today.getTime() - updatedDay.getTime()) / 86400000,
  );

  if (daysAgo <= 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  if (daysAgo < 7) return `${daysAgo} days ago`;

  return date.toLocaleDateString();
}

export default function ProjectsPage() {
  const [search, setSearch] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/projects", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load projects.");
      }

      setProjects(data.projects ?? []);
    } catch (err) {
      console.error("[PROJECTS_PAGE]", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading projects.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  const filteredProjects = projects.filter((project) =>
    `${project.name} ${project.description ?? ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <main className="flex min-h-screen bg-white text-gray-900">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

        <div className="flex-1 space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold">Projects</h1>
              <p className="mt-1 text-sm text-gray-500">
                Manage and track all your workspace projects.
              </p>
            </div>

            <Link
              href="/projects/new"
              className="flex items-center gap-2 rounded-md bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-700"
            >
              <Plus size={16} />
              New project
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-full items-center gap-2 rounded-md border border-gray-200 px-3 py-2 sm:max-w-sm">
              <Search size={17} className="text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search projects..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => void fetchProjects()}
              disabled={loading}
              className="flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {error && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-700">{error}</p>

              <button
                type="button"
                onClick={() => void fetchProjects()}
                className="text-sm font-medium text-red-700 underline"
              >
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-lg border border-gray-200 p-5"
                >
                  <div className="mb-5 h-10 w-10 rounded-md bg-gray-100" />
                  <div className="h-5 w-2/3 rounded bg-gray-100" />
                  <div className="mt-3 h-4 w-full rounded bg-gray-100" />
                  <div className="mt-2 h-4 w-1/2 rounded bg-gray-100" />
                  <div className="mt-6 border-t border-gray-100 pt-4">
                    <div className="h-3 w-1/3 rounded bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : !error && (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredProjects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="rounded-lg border border-gray-200 p-5 transition hover:border-gray-400"
                  >
                    <div className="mb-4 flex items-start justify-between">
                      <div className="rounded-md bg-gray-100 p-2">
                        <FolderKanban size={20} />
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          statusStyles[project.status] ??
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {project.status.replaceAll("_", " ")}
                      </span>
                    </div>

                    <h2 className="font-semibold">{project.name}</h2>

                    <p className="mt-2 min-h-10 text-sm text-gray-500">
                      {project.description || "No description provided."}
                    </p>

                    <div className="mt-5 flex justify-between border-t border-gray-100 pt-4 text-xs text-gray-500">
                      <span>
                        {project.members}{" "}
                        {project.members === 1 ? "member" : "members"}
                      </span>

                      <span>
                        Updated {formatUpdatedAt(project.updatedAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {filteredProjects.length === 0 && (
                <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center">
                  <FolderKanban
                    size={30}
                    className="mx-auto mb-3 text-gray-400"
                  />

                  <h2 className="font-medium text-gray-700">
                    {projects.length === 0
                      ? "No projects yet"
                      : "No projects found"}
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    {projects.length === 0
                      ? "Create your first project to get started."
                      : "Try adjusting your search."}
                  </p>

                  {projects.length === 0 && (
                    <Link
                      href="/projects/new"
                      className="mt-4 inline-flex items-center gap-2 rounded-md bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-700"
                    >
                      <Plus size={16} />
                      Create project
                    </Link>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
