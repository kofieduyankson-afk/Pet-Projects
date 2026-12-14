"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  CheckSquare,
  Network,
  Users,
  FileText,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Topbar from "@/components/dashboard/Topbar";

const sections = [
  {
    title: "Investigation board",
    description: "Visualise people, tasks and their connections.",
    href: "board",
    icon: Network,
  },
  // {
  //   title: "Tasks",
  //   description: "Manage project tasks and assignments.",
  //   href: "tasks",
  //   icon: CheckSquare,
  // },
  {
    title: "Timeline",
    description: "Track milestones and important dates.",
    href: "timeline",
    icon: CalendarDays,
  },
  {
    title: "People",
    description: "Manage the people involved in this project.",
    href: "people",
    icon: Users,
  },
  // {
  //   title: "Notes",
  //   description: "Keep project notes and development updates.",
  //   href: "notes",
  //   icon: FileText,
  // },
];

function ProjectDetailsPageContent() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  return (
    <main className="flex min-h-screen bg-white text-gray-900">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

        <div className="flex-1 space-y-6 p-6">
          <div className="text-sm text-gray-500">
            <Link href="/projects" className="hover:text-gray-900">
              Projects
            </Link>
            {" / "}
            Project details
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold">Project overview</h1>
              <p className="mt-1 text-sm text-gray-500">
                {/* Project reference: {projectId} */}
              </p>
            </div>

            <Link
              href={`/projects/${projectId}/settings`}
              className="rounded-md border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50"
            >
              Project settings
            </Link>
          </div>

          <section className="rounded-lg border border-gray-200 p-5">
            <h2 className="font-semibold">Project summary</h2>
            <p className="mt-2 text-sm text-gray-500">
              Project information and progress will appear here once the
              project is connected to the database.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {[
                ["Tasks", "0"],
                ["People", "0"],
                ["Highlights", "0"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md bg-gray-50 p-4">
                  <p className="text-sm text-gray-500">{label}</p>
                  <p className="mt-2 text-2xl font-semibold">{value}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-semibold">Project workspace</h2>

            <div className="grid gap-3 md:grid-cols-2">
              {sections.map(({ title, description, href, icon: Icon }) => (
                <Link
                  key={href}
                  href={`/projects/${projectId}/${href}`}
                  className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 p-5 hover:border-gray-400"
                >
                  <div className="flex items-start gap-3">
                    <div className="rounded-md bg-gray-100 p-2">
                      <Icon size={19} />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold">{title}</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {description}
                      </p>
                    </div>
                  </div>

                  <ArrowRight size={17} className="shrink-0 text-gray-400" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
export default function ProjectDetailsPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading project...</div>}>
      <ProjectDetailsPageContent />
    </Suspense>
  );
}