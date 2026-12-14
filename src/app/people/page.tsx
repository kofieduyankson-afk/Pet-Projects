
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  UserRound,
  RefreshCw,
  Loader2,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Topbar from "@/components/dashboard/Topbar";

interface Person {
  id: string;
  name: string;
  department: string;
  role: string | null;
  projects: number;
}

export default function PeoplePage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPeople = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/people", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch people.");
      }

      setPeople(data.people ?? []);
    } catch (err) {
      console.error("[FETCH_PEOPLE]", err);
      setError(
        err instanceof Error ? err.message : "Failed to fetch people.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPeople();
  }, [fetchPeople]);

  const filteredPeople = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return people;

    return people.filter((person) =>
      `${person.name} ${person.department} ${person.role ?? ""}`
        .toLowerCase()
        .includes(query),
    );
  }, [people, search]);

  return (
    <main className="flex min-h-screen bg-white text-gray-900">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

        <div className="flex-1 space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold">People</h1>
              <p className="mt-1 text-sm text-gray-500">
                Manage people across your workspace.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchPeople}
                disabled={loading}
                className="flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <Link
                href="/people/new"
                className="flex items-center gap-2 rounded-md bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-700"
              >
                <Plus size={16} />
                Add person
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 sm:max-w-sm">
            <Search size={17} className="text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search people..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          <div className="overflow-hidden rounded-lg border border-gray-200">
            <div className="grid grid-cols-12 gap-4 border-b border-gray-200 bg-gray-50 px-5 py-3 text-xs font-medium text-gray-500">
              <div className="col-span-5">PERSON</div>
              <div className="col-span-3">DEPARTMENT</div>
              <div className="col-span-2">ROLE</div>
              <div className="col-span-2 text-right">PROJECTS</div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-gray-500">
                <Loader2 size={17} className="animate-spin" />
                Loading people...
              </div>
            ) : error ? (
              <div className="space-y-3 p-8 text-center">
                <p className="text-sm text-red-600">{error}</p>
                <button
                  type="button"
                  onClick={fetchPeople}
                  className="text-sm font-medium text-gray-900 underline"
                >
                  Try again
                </button>
              </div>
            ) : filteredPeople.length === 0 ? (
              <div className="p-10 text-center">
                <UserRound
                  size={28}
                  className="mx-auto mb-3 text-gray-300"
                />
                <p className="text-sm font-medium text-gray-700">
                  {search ? "No people found." : "No people yet."}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {search
                    ? "Try a different search."
                    : "Add someone to your workspace to get started."}
                </p>
              </div>
            ) : (
              filteredPeople.map((person) => (
                <Link
                  key={person.id}
                  href={`/people/${person.id}`}
                  className="grid grid-cols-12 items-center gap-4 border-b border-gray-100 px-5 py-4 last:border-0 hover:bg-gray-50"
                >
                  <div className="col-span-5 flex min-w-0 items-center gap-3">
                    <div className="rounded-full bg-gray-100 p-2">
                      <UserRound size={17} />
                    </div>

                    <span className="truncate text-sm font-medium">
                      {person.name}
                    </span>
                  </div>

                  <div className="col-span-3 truncate text-sm text-gray-600">
                    {person.department}
                  </div>

                  <div className="col-span-2 truncate text-sm text-gray-600">
                    {person.role || "—"}
                  </div>

                  <div className="col-span-2 text-right text-sm text-gray-600">
                    {person.projects}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
