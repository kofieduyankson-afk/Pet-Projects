
"use client";
import { useUserTheme } from "@/contexts/ThemeContext";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  UserRound,
  BriefcaseBusiness,
  Mail,
  Phone,
  Building2,
  FileText,
  Plus,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Topbar from "@/components/dashboard/Topbar";

export default function NewPersonPage() {
  const router = useRouter();
  const { theme, mode } = useUserTheme();
  const [name, setName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [employmentType, setEmploymentType] = useState("NORMAL");
const [workspaceMode, setWorkspaceMode] = useState<
  "PROJECT_MANAGEMENT" | "GOSSIP_TRACKER"
>("PROJECT_MANAGEMENT");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
const [loadingMode, setLoadingMode] = useState(true);

useEffect(() => {
  async function loadWorkspaceMode() {
    try {
      const response = await fetch("/api/people");

      if (!response.ok) {
        throw new Error("Unable to load workspace mode.");
      }

      const data = await response.json();

      setWorkspaceMode(
        data.workspace?.mode === "GOSSIP_TRACKER"
          ? "GOSSIP_TRACKER"
          : "PROJECT_MANAGEMENT",
      );
    } catch (error) {
      console.error("[WORKSPACE_MODE]", error);
      setError("Unable to determine workspace mode.");
    } finally {
      setLoadingMode(false);
    }
  }

  loadWorkspaceMode();
}, []); 
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setError("Person's name is required.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch("/api/people", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          jobTitle: jobTitle.trim(),
          department: department.trim(),
          email: email.trim(),
          phone: phone.trim(),
          bio: bio.trim(),
          employmentType,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create person.");
      }

      router.push("/people");
      router.refresh();
    } catch (err) {
      console.error("[CREATE_PERSON]", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating the person.",
      );

      setSaving(false);
    }
  }

  const inputClass =
    "h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100";

  const labelClass = "mb-2 block text-xs font-semibold text-gray-700";

  return (
    <main className="flex min-h-screen bg-gray-50 text-gray-900">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

        <div className="mx-auto w-full max-w-5xl flex-1 p-5 sm:p-8">
          <Link
            href="/people"
            className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-gray-500 transition hover:text-gray-900"
          >
            <ArrowLeft size={15} />
            Back to people
          </Link>

          {/* Page heading */}
          <div className="mb-8 flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-orange-100 bg-orange-50 text-orange-600">
              <UserRound size={22} />
            </div>

            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Add a person
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Create a profile for someone in your workspace.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                <span className="font-semibold">Error:</span>
                <span>{error}</span>
              </div>
            )}

            {/* Basic information */}
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="border-b border-gray-100 px-6 py-5">
                <div className="flex items-center gap-3">
                  <UserRound size={17} className="text-orange-600" />
                  <div>
                    <h2 className="text-sm font-semibold">
                      Basic information
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                      Personal details and identification.
                    </p>
                  </div>
                </div>
              </div>


              <div className="grid gap-5 p-6 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="person-name" className={labelClass}>
                    Full name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="person-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. John Mensah"
                    required
                    maxLength={150}
                    autoFocus
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="email" className={labelClass}>
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="john@example.com"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="phone" className={labelClass}>
                    Phone number
                  </label>
                  <div className="relative">
                    <Phone
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+233..."
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Professional information */}
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="border-b border-gray-100 px-6 py-5">
                <div className="flex items-center gap-3">
                  <BriefcaseBusiness
                    size={17}
                    className="text-orange-600"
                  />
                  <div>
                    <h2 className="text-sm font-semibold">
                      Department and Role
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                      Role, department and employment details.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 p-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="job-title" className={labelClass}>
                   Departmment
                  </label>
                  <input
                    id="job-title"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g.Information Tecnology"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="department" className={labelClass}>
                  Role / Position
                  </label>
                  <div className="relative">
                    <Building2
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      id="department"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g.Compliance"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                  <p className="mt-2 text-[11px] leading-5 text-gray-400">
                 
                  </p>
                </div>
              
                 <div>
              
      {mode === "GOSSIP_TRACKER" ? (
            //Employee type dropdown
       <div className="sm:col-span-2">
                  <label htmlFor="employment-type" className={labelClass}>
                   Employment type
                  </label>
                  <select
                    id="employment-type"
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    className={`${inputClass} cursor-pointer`}
                  >
                 

                       <option value="NORMAL">Normal</option>
                    <option value="SAINT">Saint</option>
                    <option value="ASHAWO">Ashawo</option>
                 
                      <option value="DELUSIONAl">Delusional</option>
                    <option value="MENTALLY_INEPT">Mentally Inept</option>
                    <option value="SPAWN_OF_SATAN">Spawn of Satan</option>
                    <option value="PROBLEMATIC">Problematic</option>
                    <option value="WEIRD">Weirdo</option>
                    <option className="bg-white text-gray-900" value="DRAMATIC">Dramatic</option>
<option className="bg-white text-gray-900" value="YAPPERS">Yappers</option>
<option className="bg-white text-gray-900" value="HYPOCRITE">Hypocrite</option>
<option className="bg-white text-gray-900" value="HOLY_CO">Holy Co</option>
<option className="bg-white text-gray-900" value="PICK_ME">Pick Me</option>
<option className="bg-white text-gray-900" value="FRAUDSTER">Fraudster</option>
<option className="bg-white text-gray-900" value="BROKE">Broke</option>
<option className="bg-white text-gray-900" value="IMPOTENT">Impotent</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
      ) : (
        <div className="sm:col-span-2">
                  <label htmlFor="employment-type" className={labelClass}>
                   Employment type
                  </label>
                  <select
                    id="employment-type"
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    className={`${inputClass} cursor-pointer`}
                  >
                    <option value="FULL_TIME">Full-time</option>
                    <option value="PART_TIME">Part-time</option>
                    <option value="INTERN">Intern</option>
                    <option value="CONTRACTOR">Contractor</option>
                    <option value="OTHER">Other</option>
                      
                  </select>
                </div>
      )}
    </div>
             
              </div>
            </section>

            {/* Biography */}
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="border-b border-gray-100 px-6 py-5">
                <div className="flex items-center gap-3">
                  <FileText size={17} className="text-orange-600" />
                  <div>
                    <h2 className="text-sm font-semibold">
                      About this person
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                      Add background information or additional context.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <label htmlFor="bio" className={labelClass}>
                  Biography
                </label>
                <textarea
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Write a short description about this person, their experience, responsibilities or involvement..."
                  rows={5}
                  className="w-full resize-y rounded-lg border border-gray-200 bg-white p-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
                <p className="mt-2 text-[11px] text-gray-400">
                  This information can be updated later from their profile.
                </p>
              </div>
            </section>

            {/* Actions */}
            <div className="flex flex-col-reverse justify-between gap-3 border-t border-gray-200 pt-5 sm:flex-row sm:items-center">
              <p className="text-xs text-gray-400">
                Fields marked with * are required.
              </p>

              <div className="flex items-center justify-end gap-3">
                <Link
                  href="/people"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-gray-900 px-5 text-sm font-medium text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      Add person
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
