
"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, BriefcaseBusiness, CalendarDays, ClipboardList,
  FolderKanban, Loader2, Mail, Pencil, Phone, Trash2, UserRound,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Topbar from "@/components/dashboard/Topbar";

interface PersonProfile {
  id: string;
  workspaceId: string;
  userId: string | null;
  name: string;
  alias: string | null;
  jobTitle: string | null;
  email: string | null;
  phone: string | null;
  bio: string | null;
  avatarUrl: string | null;
  skills: string[];
  metadata: Record<string, unknown> | null;
  employmentType: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  department: { id: string; name: string; color: string | null } | null;
  projectMemberships: {
    role: string;
    title: string | null;
    project: { id: string; name: string; status: string };
  }[];
  assignedTasks: {
    id: string;
    title: string;
    status: string;
    priority: string;
    dueDate: string | null;
    project: { id: string; name: string };
  }[];
  _count: {
    projectMemberships: number;
    assignedTasks: number;
    notes: number;
  };
}

function formatDate(value: string | null) {
  if (!value) return "Not available";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function statusClass(status: string) {
  switch (status) {
    case "COMPLETED":
    case "DONE":
      return "bg-green-50 text-green-700";
    case "ACTIVE":
    case "IN_PROGRESS":
      return "bg-blue-50 text-blue-700";
    case "ON_HOLD":
    case "BLOCKED":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "Not provided";
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
}

function PersonDetailContent() {
  const params = useParams<{ personId: string }>();
  const router = useRouter();
  const personId = params.personId;

  const [person, setPerson] = useState<PersonProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const fetchPerson = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`/api/people/${encodeURIComponent(personId)}`, {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Failed to fetch person.");
      setPerson(data.person);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch person.");
    } finally {
      setLoading(false);
    }
  }, [personId]);

  useEffect(() => {
    void fetchPerson();
  }, [fetchPerson]);

  async function handleArchive() {
    if (!window.confirm("Archive this person? They will no longer appear in the active People list.")) return;

    try {
      setDeleting(true);
      const response = await fetch(`/api/people/${encodeURIComponent(personId)}`, {
        method: "DELETE",
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Failed to archive person.");
      router.push("/people");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to archive person.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-white text-gray-900">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

        <div className="flex-1 space-y-6 p-6">
          <Link href="/people" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900">
            <ArrowLeft size={16} /> Back to people
          </Link>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-gray-500">
              <Loader2 size={18} className="animate-spin" /> Loading profile...
            </div>
          ) : error && !person ? (
            <div className="rounded-lg border p-8 text-center">
              <p className="text-sm text-red-600">{error}</p>
              <button type="button" onClick={fetchPerson} className="mt-3 text-sm font-medium underline">
                Try again
              </button>
            </div>
          ) : person ? (
            <>
              {error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-orange-50">
                    {person.avatarUrl ? (
                      <img src={person.avatarUrl} alt={`${person.name} profile`} className="h-full w-full object-cover" />
                    ) : (
                      <UserRound size={32} className="text-orange-600" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-2xl font-semibold">{person.name}</h1>
                    {person.alias && <p className="mt-0.5 text-sm text-gray-500">Also known as {person.alias}</p>}
                    <p className="mt-1 text-sm text-gray-500">
                      {person.jobTitle || "No job title"}
                      {person.department ? ` · ${person.department.name}` : ""}
                    </p>
                    {person.employmentType && (
                      <span className="mt-2 inline-flex rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700">
                        {person.employmentType.replaceAll("_", " ")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link href={`/people/${person.id}/edit`} className="flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50">
                    <Pencil size={15} /> Edit
                  </Link>
                  <button type="button" onClick={handleArchive} disabled={deleting}
                    className="flex items-center gap-2 rounded-md border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50">
                    {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                    Archive
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-lg border border-gray-200 p-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500"><FolderKanban size={16} /> Projects</div>
                  <p className="mt-2 text-2xl font-semibold">{person._count.projectMemberships}</p>
                </div>
                <div className="rounded-lg border border-gray-200 p-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500"><ClipboardList size={16} /> Assigned tasks</div>
                  <p className="mt-2 text-2xl font-semibold">{person._count.assignedTasks}</p>
                </div>
                <div className="rounded-lg border border-gray-200 p-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500"><BriefcaseBusiness size={16} /> Notes</div>
                  <p className="mt-2 text-2xl font-semibold">{person._count.notes}</p>
                </div>
                <div className="rounded-lg border border-gray-200 p-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500"><CalendarDays size={16} /> Added</div>
                  <p className="mt-2 text-sm font-semibold">{formatDate(person.createdAt)}</p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-1">
                  <section className="space-y-4 rounded-lg border border-gray-200 p-5">
                    <h2 className="font-semibold">Personal information</h2>

                    <div>
                      <p className="text-xs text-gray-500">Department</p>
                      <p className="mt-1 text-sm font-medium">{person.department?.name || "Unassigned"}</p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Employment type</p>
                      <p className="mt-1 text-sm font-medium">{person.employmentType?.replaceAll("_", " ") || "Not specified"}</p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Email</p>
                      <div className="mt-1 flex items-center gap-2 text-sm">
                        <Mail size={14} className="shrink-0 text-gray-400" />
                        {person.email ? <a href={`mailto:${person.email}`} className="break-all hover:underline">{person.email}</a> : "Not provided"}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Phone</p>
                      <div className="mt-1 flex items-center gap-2 text-sm">
                        <Phone size={14} className="text-gray-400" />
                        {person.phone || "Not provided"}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Alias</p>
                      <p className="mt-1 text-sm">{person.alias || "Not provided"}</p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Linked app user ID</p>
                      <p className="mt-1 break-all text-sm">{person.userId || "Not linked"}</p>
                    </div>
                  </section>

                  <section className="rounded-lg border border-gray-200 p-5">
                    <h2 className="font-semibold">Skills</h2>
                    {person.skills?.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {person.skills.map((skill, index) => (
                          <span key={`${skill}-${index}`} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700">
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-gray-500">No skills added.</p>
                    )}
                  </section>

                  <section className="rounded-lg border border-gray-200 p-5">
                    <h2 className="font-semibold">Record information</h2>
                    <div className="mt-4 space-y-3">
                      <div>
                        <p className="text-xs text-gray-500">Person ID</p>
                        <p className="mt-1 break-all text-xs">{person.id}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Workspace ID</p>
                        <p className="mt-1 break-all text-xs">{person.workspaceId}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Created</p>
                        <p className="mt-1 text-sm">{formatDate(person.createdAt)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Last updated</p>
                        <p className="mt-1 text-sm">{formatDate(person.updatedAt)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Archived</p>
                        <p className="mt-1 text-sm">{person.archivedAt ? formatDate(person.archivedAt) : "No"}</p>
                      </div>
                    </div>
                  </section>
                </div>

                <div className="space-y-6 lg:col-span-2">
                  <section className="rounded-lg border border-gray-200 p-5">
                    <h2 className="font-semibold">About</h2>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                      {person.bio || "No biography has been added yet."}
                    </p>
                  </section>

                  <section className="rounded-lg border border-gray-200 p-5">
                    <h2 className="font-semibold">Additional metadata</h2>
                    {person.metadata && Object.keys(person.metadata).length > 0 ? (
                      <pre className="mt-3 overflow-x-auto rounded-md bg-gray-50 p-4 text-xs leading-5 text-gray-700">
                        {JSON.stringify(person.metadata, null, 2)}
                      </pre>
                    ) : (
                      <p className="mt-3 text-sm text-gray-500">No additional metadata.</p>
                    )}
                  </section>

                  <section className="overflow-hidden rounded-lg border border-gray-200">
                    <div className="border-b border-gray-100 px-5 py-4">
                      <h2 className="font-semibold">Projects</h2>
                    </div>
                    {person.projectMemberships.length === 0 ? (
                      <p className="p-6 text-sm text-gray-500">This person is not assigned to any projects yet.</p>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {person.projectMemberships.map((membership, index) => (
                          <Link key={`${membership.project.id}-${index}`} href={`/projects/${membership.project.id}`}
                            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-gray-50">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{membership.project.name}</p>
                              <p className="mt-1 text-xs text-gray-500">
                                {membership.title || membership.role.replaceAll("_", " ")}
                              </p>
                            </div>
                            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${statusClass(membership.project.status)}`}>
                              {membership.project.status.replaceAll("_", " ")}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="overflow-hidden rounded-lg border border-gray-200">
                    <div className="border-b border-gray-100 px-5 py-4">
                      <h2 className="font-semibold">Assigned tasks</h2>
                    </div>
                    {person.assignedTasks.length === 0 ? (
                      <p className="p-6 text-sm text-gray-500">No tasks assigned to this person yet.</p>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {person.assignedTasks.map((task) => (
                          <div key={task.id} className="flex items-center justify-between gap-4 px-5 py-4">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{task.title}</p>
                              <p className="mt-1 truncate text-xs text-gray-500">
                                {task.project.name}{task.dueDate ? ` · Due ${formatDate(task.dueDate)}` : ""}
                              </p>
                              <p className="mt-1 text-xs text-gray-400">Priority: {task.priority.replaceAll("_", " ")}</p>
                            </div>
                            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${statusClass(task.status)}`}>
                              {task.status.replaceAll("_", " ")}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </main>
  );
}

function PersonDetailFallback() {
  return (
    <main className="flex min-h-screen bg-white text-gray-900">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <div className="flex flex-1 items-center justify-center gap-2 text-sm text-gray-500">
          <Loader2 size={18} className="animate-spin" /> Loading profile...
        </div>
      </div>
    </main>
  );
}

export default function PersonDetailPage() {
  return (
    <Suspense fallback={<PersonDetailFallback />}>
      <PersonDetailContent />
    </Suspense>
  );
}
