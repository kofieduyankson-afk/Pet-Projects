
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  FolderKanban,
  Plus,
  Users,
  UserRound,
  RefreshCw,
} from "lucide-react";

import Sidebar from "@/components/dashboard/Sidebar";
import Topbar from "@/components/dashboard/Topbar";

type Project = {
  id: string;
  name: string;
  description?: string | null;
  status?: string;
  updatedAt?: string;
  createdAt?: string;
};

type Person = {
  id: string;
  name: string;
  jobTitle?: string | null;
  role?: string | null;
  department?: string | { name: string } | null;
  avatarUrl?: string | null;
};
import { useUserTheme } from "@/contexts/ThemeContext";
export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { theme, mode,  } = useUserTheme();
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [projectsResponse, peopleResponse] = await Promise.all([
        fetch("/api/projects", { cache: "no-store" }),
        fetch("/api/people", { cache: "no-store" }),
      ]);
if (!projectsResponse.ok || !peopleResponse.ok) {
  const projectsError = await projectsResponse.clone().text();
  const peopleError = await peopleResponse.clone().text();

  console.error("[DASHBOARD_LOAD]", {
    projectsStatus: projectsResponse.status,
    projectsError,
    peopleStatus: peopleResponse.status,
    peopleError,
  });

  throw new Error("Unable to load workspace information.");
}

      const projectsData = await projectsResponse.json();
      const peopleData = await peopleResponse.json();

      const projectList = Array.isArray(projectsData)
        ? projectsData
        : projectsData.projects ?? [];

      const peopleList = Array.isArray(peopleData)
        ? peopleData
        : peopleData.people ?? [];

      setProjects(
        [...projectList].sort(
          (a: Project, b: Project) =>
            new Date(b.updatedAt ?? b.createdAt ?? 0).getTime() -
            new Date(a.updatedAt ?? a.createdAt ?? 0).getTime()
        )
      );

      setPeople(peopleList);
    } catch (err) {
      console.error("[DASHBOARD_LOAD]", err);
      setError("Could not load your workspace. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const recentProject = projects[0];

  const getDepartment = (person: Person) => {
    if (typeof person.department === "string") {
      return person.department;
    }

    return person.department?.name ?? "Unassigned";
  };

  const formatStatus = (status?: string) => {
    if (!status) return "In progress";

    return status
      .replaceAll("_", " ")
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const formatDate = (date?: string) => {
    if (!date) return "Recently updated";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Recently updated";
    }

    return parsed.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <main className="flex min-h-screen bg-gray-50 text-gray-900">
      <div className="hidden md:block">
        <Sidebar />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

        <div className="mx-auto w-full max-w-[1600px] flex-1 space-y-7 p-4 sm:p-6 lg:p-8">
          {/* Header */}
          <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-600">
                Your workspace
              </p>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl">
                Workspace overview
                
              </h1>
{mode === "GOSSIP_TRACKER" ? (
        <h1>New Gist Person</h1>
      ) : (
        <h1>New Workspace Person</h1>
      )}
              <p className="mt-2 text-sm text-gray-500">
                Manage your projects, people, and relationships.
              </p>
            </div>

            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </section>

          {error && (
            <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-red-700">{error}</p>

              <button
                onClick={loadDashboard}
                className="text-left text-sm font-semibold text-red-700 hover:underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Quick stats */}
          <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 sm:text-sm">
                  Projects
                </span>
                <FolderKanban size={18} className="text-orange-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-gray-950">
                {loading ? "—" : projects.length}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Workspace projects
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 sm:text-sm">
                  People
                </span>
                <Users size={18} className="text-orange-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-gray-950">
                {loading ? "—" : people.length}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                People in your workspace
              </p>
            </div>

            <Link
              href="/projects/new"
              className="col-span-2 flex items-center justify-between rounded-xl bg-orange-500 p-4 text-white transition hover:bg-orange-600 sm:col-span-1 sm:p-5"
            >
              <div>
                <p className="text-sm font-semibold">Create a project</p>
                <p className="mt-1 text-xs text-orange-100">
                  Start something new
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/20">
                <Plus size={22} />
              </div>
            </Link>
          </section>

          {/* Main content */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
            {/* Recent project */}
            <div className="min-w-0 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-950">
                    Most recent project
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Pick up where you left off.
                  </p>
                </div>

                <Link
                  href="/projects"
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 sm:text-sm"
                >
                  All projects
                </Link>
              </div>

              {loading ? (
                <div className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-white" />
              ) : recentProject ? (
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                  <div className="h-2 bg-orange-500" />

                  <div className="space-y-5 p-5 sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                        {formatStatus(recentProject.status)}
                      </span>

                      <span className="flex items-center gap-1.5 text-xs text-gray-400">
                        <CalendarDays size={14} />
                        Updated {formatDate(recentProject.updatedAt)}
                      </span>
                    </div>

                    <div>
                      <h3 className="break-words text-xl font-bold text-gray-950 sm:text-2xl">
                        {recentProject.name}
                      </h3>

                      <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                        {recentProject.description ||
                          "No project description has been added yet."}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 pt-5">
                      <Link
                        href={`/projects/${recentProject.id}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-gray-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
                      >
                        Open project
                        <ArrowRight size={15} />
                      </Link>

                      <Link
                        href="/projects"
                        className="rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
                      >
                        View all
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-500">
                    <BriefcaseBusiness size={22} />
                  </div>

                  <h3 className="mt-4 font-semibold text-gray-900">
                    No projects yet
                  </h3>

                  <p className="mt-1 max-w-xs text-sm text-gray-500">
                    Create your first project to start organizing your work.
                  </p>

                  <Link
                    href="/projects/new"
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                  >
                    <Plus size={16} />
                    New project
                  </Link>
                </div>
              )}
            </div>

            {/* People list */}
            <div className="min-w-0 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-950">
                    People
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Your workspace members.
                  </p>
                </div>

                <Link
                  href="/people"
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 sm:text-sm"
                >
                  View all
                </Link>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                {loading ? (
                  <div className="space-y-4 p-5">
                    {[1, 2, 3].map((item) => (
                      <div
                        key={item}
                        className="h-12 animate-pulse rounded-lg bg-gray-100"
                      />
                    ))}
                  </div>
                ) : people.length > 0 ? (
                  <div className="divide-y divide-gray-100">
                    {people.slice(0, 6).map((person) => (
                      <Link
                        key={person.id}
                        href={`/people/${person.id}`}
                        className="flex min-w-0 items-center gap-3 p-4 transition hover:bg-gray-50"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-50 text-orange-600">
                          {person.avatarUrl ? (
                            <img
                              src={person.avatarUrl}
                              alt={person.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <UserRound size={18} />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {person.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-gray-500">
                            {person.jobTitle ||
                              person.role ||
                              getDepartment(person)}
                          </p>
                        </div>

                        <ArrowRight
                          size={15}
                          className="shrink-0 text-gray-300"
                        />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center px-5 py-10 text-center">
                    <Users size={24} className="text-gray-300" />
                    <p className="mt-3 text-sm font-semibold text-gray-800">
                      No people added yet
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Add people to start building your project team.
                    </p>
                    <Link
                      href="/people/new"
                      className="mt-4 text-sm font-semibold text-orange-600 hover:text-orange-700"
                    >
                      Add a person
                    </Link>
                  </div>
                )}

                {people.length > 6 && (
                  <Link
                    href="/people"
                    className="block border-t border-gray-100 px-4 py-3 text-center text-xs font-semibold text-orange-600 hover:bg-gray-50"
                  >
                    View all {people.length} people
                  </Link>
                )}
              </div>
            </div>
          </section>

          {/* Quick actions */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-gray-950">
              Quick actions
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Link
                href="/projects/new"
                className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 transition hover:border-orange-200 hover:shadow-sm"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Plus size={19} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    New project
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Create a workspace project
                  </p>
                </div>
                <ArrowRight
                  size={16}
                  className="text-gray-300 transition group-hover:text-orange-500"
                />
              </Link>

              <Link
                href="/people/new"
                className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 transition hover:border-orange-200 hover:shadow-sm"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Users size={19} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    Add a person
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Add someone to your workspace
                  </p>
                </div>
                <ArrowRight
                  size={16}
                  className="text-gray-300 transition group-hover:text-orange-500"
                />
              </Link>

              <Link
                href="/relationships"
                className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 transition hover:border-orange-200 hover:shadow-sm sm:col-span-2 lg:col-span-1"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <BriefcaseBusiness size={19} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    Relationships
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Explore connections
                  </p>
                </div>
                <ArrowRight
                  size={16}
                  className="text-gray-300 transition group-hover:text-orange-500"
                />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
