
"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, Camera, Loader2, Upload, UserRound, X,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import Topbar from "@/components/dashboard/Topbar";
import { useUserTheme } from "@/contexts/ThemeContext";

interface PersonData {
  id: string;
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
  userId: string | null;
  createdAt: string;
  updatedAt: string;
  department: { name: string } | null;
}

const inputClass =
  "w-full rounded-md border border-gray-200 px-3 py-2 text-sm outline-none focus:border-gray-900";
const labelClass = "mb-2 block text-sm font-medium text-gray-700";

function EditPersonPageContent() {
  const params = useParams<{ personId: string }>();
  const router = useRouter();
  const personId = params.personId;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { theme, mode,  } = useUserTheme();
  const [name, setName] = useState("");
  const [alias, setAlias] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [metadata, setMetadata] = useState("{}");
  const [employmentType, setEmploymentType] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [createdAt, setCreatedAt] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [error, setError] = useState("");
  const [avatarMessage, setAvatarMessage] = useState("");

  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const fetchPerson = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`/api/people/${encodeURIComponent(personId)}`, {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Failed to load person.");

      const person: PersonData = data.person;
      setName(person.name || "");
      setAlias(person.alias || "");
      setJobTitle(person.jobTitle || "");
      setDepartment(person.department?.name || "");
      setEmail(person.email || "");
      setPhone(person.phone || "");
      setBio(person.bio || "");
      setSkills((person.skills || []).join(", "));
      setMetadata(JSON.stringify(person.metadata ?? {}, null, 2));
      setEmploymentType(person.employmentType || "");
      setAvatarUrl(person.avatarUrl || null);
      setUserId(person.userId);
      setCreatedAt(person.createdAt);
      setUpdatedAt(person.updatedAt);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load person.");
    } finally {
      setLoading(false);
    }
  }, [personId]);

  useEffect(() => {
    void fetchPerson();
  }, [fetchPerson]);

  function handleAvatarSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setAvatarMessage("");

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Profile pictures cannot exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  }

  async function handleAvatarUpload() {
    if (!selectedFile) return;

    try {
      setUploadingAvatar(true);
      setError("");
      setAvatarMessage("");

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(
        `/api/people/${encodeURIComponent(personId)}/avatar`,
        { method: "POST", body: formData },
      );
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Upload failed.");

      setAvatarUrl(data.avatarUrl);
      setSelectedFile(null);
      setAvatarMessage("Profile picture updated successfully.");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload picture.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setError("Person's name is required.");
      return;
    }

    let parsedMetadata: Record<string, unknown>;

    try {
      const parsed: unknown = JSON.parse(metadata || "{}");
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Metadata must be a JSON object.");
      }
      parsedMetadata = parsed as Record<string, unknown>;
    } catch {
      setError("Metadata must contain valid JSON in object format.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch(`/api/people/${encodeURIComponent(personId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          alias: alias.trim() || null,
          jobTitle: jobTitle.trim() || null,
          department: department.trim() || null,
          email: email.trim() || null,
          phone: phone.trim() || null,
          bio: bio.trim() || null,
          skills: skills.split(",").map((skill) => skill.trim()).filter(Boolean),
          metadata: Object.keys(parsedMetadata).length ? parsedMetadata : null,
          employmentType: employmentType || null,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update person.");

      router.push(`/people/${personId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update person.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-white text-gray-900">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

        <div className="mx-auto w-full flex-1 space-y-6 p-6">
          <Link href={`/people/${personId}`} className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900">
            <ArrowLeft size={16} /> Back to profile
          </Link>

          <div>
            <h1 className="text-2xl font-semibold">Edit person</h1>
            <p className="mt-1 text-sm text-gray-500">
              Update this person's workspace information.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-20 text-sm text-gray-500">
              <Loader2 size={18} className="animate-spin" /> Loading person...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-gray-200 p-6">
              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
              )}

              <section className="space-y-4">
                <div>
                  <h2 className="text-sm font-semibold">Profile picture</h2>
                  <p className="mt-1 text-xs text-gray-500">JPG, PNG or WebP. Maximum 5 MB.</p>
                </div>

                <div className="flex flex-wrap items-center gap-5">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border bg-orange-50">
                    {previewUrl || avatarUrl ? (
                      <img src={previewUrl || avatarUrl || ""} alt="Profile" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-2xl font-bold text-orange-600">
                        {initials || <UserRound size={30} />}
                      </span>
                    )}
                  </div>

                  <div className="space-y-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarSelection}
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploadingAvatar}
                        className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50">
                        <Camera size={16} /> Choose image
                      </button>
                      {selectedFile && (
                        <button type="button" onClick={() => {
                          setSelectedFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }} disabled={uploadingAvatar} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                          <X size={15} /> Cancel
                        </button>
                      )}
                    </div>
                    {selectedFile && (
                      <div className="space-y-2">
                        <p className="max-w-xs truncate text-xs text-gray-500">{selectedFile.name}</p>
                        <button type="button" onClick={handleAvatarUpload} disabled={uploadingAvatar}
                          className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60">
                          {uploadingAvatar ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                          {uploadingAvatar ? "Uploading..." : "Upload photo"}
                        </button>
                      </div>
                    )}
                    {avatarMessage && <p className="text-xs font-medium text-green-700">{avatarMessage}</p>}
                  </div>
                </div>
              </section>

              <div className="border-t border-gray-100" />

              <section className="space-y-4">
                <h2 className="text-sm font-semibold">Basic information</h2>

                <div>
                  <label htmlFor="person-name" className={labelClass}>Full name *</label>
                  <input id="person-name" value={name} onChange={(e) => setName(e.target.value)}
                    required maxLength={150} className={inputClass} />
                </div>

                <div>
                  <label htmlFor="alias" className={labelClass}>Alias / Known as</label>
                  <input id="alias" value={alias} onChange={(e) => setAlias(e.target.value)}
                    placeholder="Department" className={inputClass} />
                </div>

                <div>
                  <label htmlFor="job-title" className={labelClass}>Job title</label>
                  <input id="job-title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Software Developer" className={inputClass} />
                </div>

                <div>
                  <label htmlFor="department" className={labelClass}>Department</label>
                  <input id="department" value={department} onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Engineering" className={inputClass} />
                  <p className="mt-1 text-xs text-gray-500">Enter an existing or new department. Leave blank to remove it.</p>
                </div>
              </section>

              <div className="border-t border-gray-100" />

              <section className="space-y-4">
                <h2 className="text-sm font-semibold">Contact information</h2>
                <div>
                  <label htmlFor="email" className={labelClass}>Email address</label>
                  <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="phone" className={labelClass}>Phone number</label>
                  <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
                </div>
              </section>

              <div className="border-t border-gray-100" />
           
              <section className="space-y-4">
                <h2 className="text-sm font-semibold">Work information</h2>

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
                 

                        <option className="bg-white text-gray-900" value="NORMAL">Normal</option>
      <option className="bg-white text-gray-900" value="SAINT">Saint</option>
      <option className="bg-white text-gray-900" value="ASHAWO">Ashawo</option>
      <option className="bg-white text-gray-900" value="DELUSIONAL">Delusional</option>
      <option className="bg-white text-gray-900" value="MENTALLY_INEPT">Mentally Inept</option>
      <option className="bg-white text-gray-900" value="SPAWN_OF_SATAN">Spawn of Satan</option>
      <option className="bg-white text-gray-900" value="PROBLEMATIC">Problematic</option>
      <option className="bg-white text-gray-900" value="WEIRD">Weirdo</option>
      <option className="bg-white text-gray-900" value="DRAMATIC">Dramatic</option>
<option className="bg-white text-gray-900" value="YAPPERS">Yappers</option>
<option className="bg-white text-gray-900" value="HYPOCRITE">Hypocrite</option>
<option className="bg-white text-gray-900" value="HOLY_CO">Holy Co</option>
<option className="bg-white text-gray-900" value="PICK_ME">Pick Me</option>
<option className="bg-white text-gray-900" value="FRAUDSTER">Fraudster</option>
<option className="bg-white text-gray-900" value="BROKE">Broke</option>
<option className="bg-white text-gray-900" value="IMPOTENT">Impotent</option>
      <option className="bg-white text-gray-900" value="OTHER">Other</option>
      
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
                    <option className="bg-white text-gray-900" value="FULL_TIME">Full-time</option>
      <option className="bg-white text-gray-900" value="PART_TIME">Part-time</option>
      <option className="bg-white text-gray-900" value="INTERN">Intern</option>
      <option className="bg-white text-gray-900" value="CONTRACTOR">Contractor</option>
      <option className="bg-white text-gray-900" value="OTHER">Other</option>
                      
                  </select>
                </div>
      )}
                <div>
                  <label htmlFor="skills" className={labelClass}>Skills</label>
                  <input id="skills" value={skills} onChange={(e) => setSkills(e.target.value)}
                    placeholder="TypeScript, Project Management, Design" className={inputClass} />
                  <p className="mt-1 text-xs text-gray-500">Separate skills with commas.</p>
                </div>
                <div>
                  <label htmlFor="bio" className={labelClass}>Bio / Description</label>
                  <textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)}
                    rows={5} placeholder="Add information about this person..." className={`${inputClass} resize-y`} />
                </div>
              </section>

              <div className="border-t border-gray-100" />

              {/* <section className="space-y-3">
                <div>
                  <h2 className="text-sm font-semibold">Additional metadata</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Optional JSON object for extra information specific to this person.
                  </p>
                </div>
                <textarea
                  id="metadata"
                  value={metadata}
                  onChange={(e) => setMetadata(e.target.value)}
                  rows={7}
                  spellCheck={false}
                  className={`${inputClass} resize-y font-mono text-xs`}
                  placeholder={'{\n  "location": "Accra",\n  "notes": "Additional details"\n}'}
                />
              </section> */}

              <div className="border-t border-gray-100" />

              <section className="space-y-3">
                <h2 className="text-sm font-semibold">Account and record information</h2>
                <div>
                  <p className="text-xs text-gray-500">Linked app user</p>
                  <p className="mt-1 break-all text-sm">{userId || "Not linked to an app user"}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-gray-500">Created</p>
                    <p className="mt-1 text-sm">{createdAt ? new Date(createdAt).toLocaleString() : "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Last updated</p>
                    <p className="mt-1 text-sm">{updatedAt ? new Date(updatedAt).toLocaleString() : "—"}</p>
                  </div>
                </div>
              </section>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
                <Link href={`/people/${personId}`} className="rounded-md border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">
                  Cancel
                </Link>
                <button type="submit" disabled={saving || uploadingAvatar}
                  className="flex items-center gap-2 rounded-md bg-gray-900 px-4 py-2 text-sm text-white hover:bg-gray-700 disabled:opacity-60">
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

export default function EditPersonPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading person...</div>}>
      <EditPersonPageContent />
    </Suspense>
  );
}
