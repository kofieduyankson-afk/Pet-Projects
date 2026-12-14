
"use client";

import Link from "next/link";
import {
  Construction,
  ArrowLeft,
  Wrench,
  Clock3,
} from "lucide-react";

export default function UnderConstructionPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#fafafa] px-6 py-12 text-gray-900">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-orange-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-orange-50 blur-3xl" />

      <div className="relative w-full max-w-xl text-center">
        {/* Icon */}
        <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-3xl border border-orange-100 bg-white shadow-sm">
          <Construction size={42} className="text-orange-500" strokeWidth={1.5} />
        </div>

        {/* Status */}
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-orange-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-orange-500" />
          Work in progress
        </div>

        {/* Heading */}
        {/* <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Something is
          <span className="block text-orange-500">under construction.</span>
        </h1> */}

        <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-gray-500 sm:text-base">
          Im lazy comeback later 
        </p>

        {/* Information
        <div className="mx-auto mt-9 grid max-w-sm grid-cols-2 gap-3">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <Wrench size={20} className="mx-auto text-orange-500" />
            <p className="mt-2 text-sm font-semibold">Being improved</p>
            <p className="mt-1 text-xs text-gray-400">New features ahead</p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <Clock3 size={20} className="mx-auto text-orange-500" />
            <p className="mt-2 text-sm font-semibold">Coming soon</p>
            <p className="mt-1 text-xs text-gray-400">Stay tuned</p>
          </div>
        </div> */}

        {/* Back button */}
        <Link
          href="/"
          className="mt-9 inline-flex items-center gap-2 rounded-lg bg-gray-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-700"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        <p className="mt-12 text-xs font-medium tracking-widest text-gray-400">
          CRUMPET
        </p>
      </div>
    </main>
  );
}
