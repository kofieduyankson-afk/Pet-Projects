
"use client";

import { useState, type FormEvent } from "react";
import {
  UserRound,
  Mail,
  CalendarDays,
  Settings,
  Save,
  ShieldCheck,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";

export default function SettingsPage() {
  const [name, setName] = useState("Crumpet User");
  const [email] = useState("user@example.com");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    // Connect the save action to your API later.
    setTimeout(() => {
      setSaving(false);
      setMessage("Settings saved successfully.");
    }, 500);
  }

  return (
    <div className="app-shell">
      <Sidebar />

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span>/</span>
            <strong>Settings</strong>
          </div>
        </header>

        <div className="page-content settings-page">
          <div className="settings-heading">
            <span className="section-eyebrow">
              <Settings size={13} />
              ACCOUNT PREFERENCES
            </span>

            <h1>Settings</h1>

            <p>
              Manage your personal information and account preferences.
            </p>
          </div>

          <section className="settings-section">
            <div className="settings-section-heading">
              <div className="settings-section-icon">
                <UserRound size={18} />
              </div>

              <div>
                <h2>Personal information</h2>
                <p>Update your account details.</p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="settings-card"
            >
              <div className="settings-field">
                <label htmlFor="name">Full name</label>

                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your full name"
                  required
                  maxLength={100}
                />
              </div>

              <div className="settings-field">
                <label htmlFor="email">Email address</label>

                <div className="settings-input-with-icon">
                  <Mail size={15} />

                  <input
                    id="email"
                    type="email"
                    value={email}
                    readOnly
                  />
                </div>

                <span className="settings-help">
                  Your account email address.
                </span>
              </div>

              <div className="settings-actions">
                <button
                  type="submit"
                  className="settings-primary-button"
                  disabled={saving || !name.trim()}
                >
                  <Save size={15} />
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>

              {message && (
                <div className="settings-alert settings-success">
                  {message}
                </div>
              )}
            </form>
          </section>

          <section className="settings-section">
            <div className="settings-section-heading">
              <div className="settings-section-icon">
                <ShieldCheck size={18} />
              </div>

              <div>
                <h2>Account information</h2>
                <p>Information about your Crumpet account.</p>
              </div>
            </div>

            <div className="settings-card">
              <div className="settings-info-row">
                <div className="settings-info-icon">
                  <Mail size={16} />
                </div>

                <div>
                  <span>Email address</span>
                  <strong>{email}</strong>
                </div>
              </div>

              <div className="settings-info-row">
                <div className="settings-info-icon">
                  <CalendarDays size={16} />
                </div>

                <div>
                  <span>Account created</span>
                  <strong>Account information unavailable</strong>
                </div>
              </div>

              <div className="settings-info-row">
                <div className="settings-info-icon">
                  <ShieldCheck size={16} />
                </div>

                <div>
                  <span>Account status</span>
                  <strong className="settings-status">
                    Active
                  </strong>
                </div>
              </div>
            </div>
          </section>

          <footer className="settings-footer">
            <span>CRUMPET SETTINGS</span>
            <span>Account preferences</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
