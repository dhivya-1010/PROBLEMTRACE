"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Settings,
  Palette,
  User,
  Bell,
  Shield,
  Globe,
  Database,
  Info,
  Save,
  RotateCcw,
  LogOut,
  Download,
  Trash2,
  Mail,
  Lock,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { UserProfile } from "@/types";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/components/auth/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import {
  AccentColor,
  FontFamily,
  FontSize,
  LanguageCode,
  LayoutDensity,
  ProfileVisibility,
  ThemeMode,
  UserPreferences,
  usePreferences,
} from "@/components/settings/PreferencesProvider";

interface SettingsViewProps {
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => Promise<void> | void;
  onNavigateAction: (view: string) => void;
}

type SettingsSection =
  | "appearance"
  | "account"
  | "notifications"
  | "privacy"
  | "language"
  | "data"
  | "about";

export function SettingsView({
  profile,
  onSaveProfile,
  onNavigateAction,
}: SettingsViewProps) {
  const { showToast } = useToast();
  const { user, signOut } = useAuth();
  const supabase = useMemo(() => createClient(), []);
  const {
    preferences,
    updatePreferences,
    resetPreferences,
    clearLocalPreferences,
    t,
  } = usePreferences();

  const [activeSection, setActiveSection] =
    useState<SettingsSection>("appearance");
  const [draftPrefs, setDraftPrefs] = useState<UserPreferences>(preferences);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);

  useEffect(() => {
    setDraftPrefs(preferences);
  }, [preferences]);

  const hasUnsavedPrefs =
    JSON.stringify(draftPrefs) !== JSON.stringify(preferences);

  // Account form state
  const [name, setName] = useState(profile.name);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Email & Password update state
  const [newEmail, setNewEmail] = useState(user?.email || "");
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Data & Delete account state
  const [isExporting, setIsExporting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setHandle(profile.handle);
    setBio(profile.bio);
  }, [profile]);

  useEffect(() => {
    if (user?.email) setNewEmail(user.email);
  }, [user?.email]);

  const handleSavePreferences = async () => {
    setIsSavingPrefs(true);
    try {
      await updatePreferences(draftPrefs);
      showToast("Preferences saved", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save preferences",
        "error"
      );
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleResetPreferences = async () => {
    setIsSavingPrefs(true);
    try {
      await resetPreferences();
      showToast("Preferences reset to defaults", "info");
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    const normalizedHandle = handle.trim().startsWith("@")
      ? handle.trim()
      : `@${handle.trim()}`;
    try {
      await onSaveProfile({
        ...profile,
        name: name.trim(),
        handle: normalizedHandle,
        bio: bio.trim(),
      });
      showToast("Profile updated successfully", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update profile",
        "error"
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || newEmail.trim() === user?.email) return;
    setIsUpdatingEmail(true);
    try {
      const { error } = await supabase.auth.updateUser({
        email: newEmail.trim(),
      });
      if (error) {
        showToast(error.message, "error");
      } else {
        showToast(
          "Verification email sent to your new address. Confirm to complete the change.",
          "success"
        );
      }
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast("Password must be at least 8 characters", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match", "error");
      return;
    }
    setIsUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        showToast(error.message, "error");
      } else {
        setNewPassword("");
        setConfirmPassword("");
        showToast("Password updated successfully", "success");
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const res = await fetch("/api/account/export", { cache: "no-store" });
      const json = await res.json();
      if (!json.ok) {
        showToast(json.error || "Failed to export data", "error");
        return;
      }
      const blob = new Blob([JSON.stringify(json.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `problemtrace-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Personal data exported", "success");
    } catch {
      showToast("Failed to export data", "error");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== "DELETE") return;
    setIsDeletingAccount(true);
    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });
      const json = await res.json();
      if (json.ok) {
        clearLocalPreferences();
        await signOut();
        setDeleteDialogOpen(false);
        showToast(json.data?.message || "Account signed out", "info");
      } else {
        showToast(json.error || "Failed to delete account", "error");
      }
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const sections: {
    id: SettingsSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
      { id: "appearance", label: "Appearance", icon: Palette },
      { id: "account", label: "Account", icon: User },
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "privacy", label: "Privacy & Security", icon: Shield },
      { id: "language", label: "Language & A11y", icon: Globe },
      { id: "data", label: "Data & Storage", icon: Database },
      { id: "about", label: "About & Support", icon: Info },
    ];

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-teal-400 flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              {t("settings.title")}
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">{t("settings.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          {hasUnsavedPrefs && (
            <span className="text-[11px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
              {t("settings.unsaved")}
            </span>
          )}
          <button
            onClick={() => onNavigateAction("profile")}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            View Profile
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {/* Section Nav */}
        <nav
          aria-label="Settings Sections"
          className="bg-white rounded-2xl border border-slate-200/90 p-2 shadow-2xs h-fit flex md:flex-col gap-1 overflow-x-auto"
        >
          {sections.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => setActiveSection(sec.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${active
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
              >
                <Icon
                  className={`w-4 h-4 ${active ? "text-teal-400" : "text-slate-400"}`}
                />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Section Content */}
        <div className="md:col-span-3 space-y-5">
          {activeSection === "appearance" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
              <h2 className="text-base font-bold text-slate-900">
                Appearance &amp; Personalization
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Theme
                  </label>
                  <select
                    value={draftPrefs.theme}
                    onChange={(e) =>
                      setDraftPrefs({
                        ...draftPrefs,
                        theme: e.target.value as ThemeMode,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white text-slate-900"
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">System Default</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Accent Color
                  </label>
                  <select
                    value={draftPrefs.accentColor}
                    onChange={(e) =>
                      setDraftPrefs({
                        ...draftPrefs,
                        accentColor: e.target.value as AccentColor,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white text-slate-900"
                  >
                    <option value="teal">Teal (Default)</option>
                    <option value="indigo">Indigo</option>
                    <option value="emerald">Emerald</option>
                    <option value="amber">Amber</option>
                    <option value="rose">Rose</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Font Family
                  </label>
                  <select
                    value={draftPrefs.fontFamily}
                    onChange={(e) =>
                      setDraftPrefs({
                        ...draftPrefs,
                        fontFamily: e.target.value as FontFamily,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white text-slate-900"
                  >
                    <option value="system">System Default</option>
                    <option value="inter">Inter</option>
                    <option value="roboto">Roboto</option>
                    <option value="poppins">Poppins</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Font Size
                  </label>
                  <select
                    value={draftPrefs.fontSize}
                    onChange={(e) =>
                      setDraftPrefs({
                        ...draftPrefs,
                        fontSize: e.target.value as FontSize,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white text-slate-900"
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Layout Density
                  </label>
                  <select
                    value={draftPrefs.layoutDensity}
                    onChange={(e) =>
                      setDraftPrefs({
                        ...draftPrefs,
                        layoutDensity: e.target.value as LayoutDensity,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white text-slate-900"
                  >
                    <option value="comfortable">Comfortable</option>
                    <option value="compact">Compact</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-medium text-slate-700">
                    Reduced Motion
                  </span>
                  <input
                    type="checkbox"
                    checked={draftPrefs.reducedMotion}
                    onChange={(e) =>
                      setDraftPrefs({
                        ...draftPrefs,
                        reducedMotion: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-teal-600"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-medium text-slate-700">
                    High Contrast
                  </span>
                  <input
                    type="checkbox"
                    checked={draftPrefs.highContrast}
                    onChange={(e) =>
                      setDraftPrefs({
                        ...draftPrefs,
                        highContrast: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-teal-600"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleResetPreferences}
                  disabled={isSavingPrefs}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t("settings.reset")}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  disabled={isSavingPrefs}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5 text-teal-400" />
                  <span>{isSavingPrefs ? "Saving..." : t("settings.save")}</span>
                </button>
              </div>
            </div>
          )}

          {activeSection === "account" && (
            <div className="space-y-5">
              <form
                onSubmit={handleSaveAccount}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4"
              >
                <h2 className="text-base font-bold text-slate-900">
                  Profile Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Display Name
                    </label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Handle
                    </label>
                    <input
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>User ID: {user?.id || profile.id}</span>
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5 text-teal-400" />
                    <span>{isSavingProfile ? "Saving..." : "Save Profile"}</span>
                  </button>
                </div>
              </form>

              <form
                onSubmit={handleUpdateEmail}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-teal-600" />
                  <span>Change Email</span>
                </h3>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                    placeholder="new-email@example.com"
                  />
                  <button
                    type="submit"
                    disabled={isUpdatingEmail}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    {isUpdatingEmail ? "Sending..." : "Update Email"}
                  </button>
                </div>
              </form>

              <form
                onSubmit={handleUpdatePassword}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-teal-600" />
                  <span>Change Password</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 8 chars)"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                  />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  {isUpdatingPassword ? "Updating..." : "Update Password"}
                </button>
              </form>
            </div>
          )}

          {activeSection === "notifications" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Notification Preferences
              </h2>
              {(
                [
                  ["notifLikes", "Likes on your problem briefs"],
                  ["notifComments", "Comments on your problem briefs"],
                  ["notifFollows", "New followers"],
                  ["notifMessages", "Direct messages"],
                  ["notifEmail", "Email digest notifications"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0 cursor-pointer"
                >
                  <span className="text-xs font-medium text-slate-700">
                    {label}
                  </span>
                  <input
                    type="checkbox"
                    checked={draftPrefs[key]}
                    onChange={(e) =>
                      setDraftPrefs({ ...draftPrefs, [key]: e.target.checked })
                    }
                    className="w-4 h-4 accent-teal-600"
                  />
                </label>
              ))}
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  disabled={isSavingPrefs}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  {isSavingPrefs ? "Saving..." : t("settings.save")}
                </button>
              </div>
            </div>
          )}

          {activeSection === "privacy" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Privacy &amp; Security
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Profile Visibility
                </label>
                <select
                  value={draftPrefs.profileVisibility}
                  onChange={(e) =>
                    setDraftPrefs({
                      ...draftPrefs,
                      profileVisibility: e.target.value as ProfileVisibility,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white text-slate-900"
                >
                  <option value="public">Public</option>
                  <option value="followers">Followers Only</option>
                  <option value="private">Private</option>
                </select>
              </div>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs font-medium text-slate-700">
                  Allow other researchers to follow you
                </span>
                <input
                  type="checkbox"
                  checked={draftPrefs.allowFollows}
                  onChange={(e) =>
                    setDraftPrefs({
                      ...draftPrefs,
                      allowFollows: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-teal-600"
                />
              </label>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                  <span>Active Session</span>
                </p>
                <p>Signed in as: {user?.email || "Authenticated user"}</p>
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  disabled={isSavingPrefs}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  {isSavingPrefs ? "Saving..." : t("settings.save")}
                </button>
              </div>
            </div>
          )}

          {activeSection === "language" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Language &amp; Accessibility
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Interface Language
                </label>
                <select
                  value={draftPrefs.language}
                  onChange={(e) =>
                    setDraftPrefs({
                      ...draftPrefs,
                      language: e.target.value as LanguageCode,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white text-slate-900"
                >
                  <option value="en">English</option>
                  <option value="ta">தமிழ் (Tamil)</option>
                </select>
              </div>
              <p className="text-xs text-slate-500">
                Keyboard navigation (Tab / Enter / Escape) and ARIA labels are enabled across navigation, modals, and post menus.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  disabled={isSavingPrefs}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  {isSavingPrefs ? "Saving..." : t("settings.save")}
                </button>
              </div>
            </div>
          )}

          {activeSection === "data" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Data &amp; Storage
              </h2>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportData}
                  disabled={isExporting}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-teal-600" />
                  <span>{isExporting ? "Exporting..." : "Export Personal Data (JSON)"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearLocalPreferences();
                    showToast("Local preferences cleared", "info");
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800"
                >
                  Clear Local Preferences
                </button>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeleteDialogOpen(true)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Account</span>
                </button>
              </div>
            </div>
          )}

          {activeSection === "about" && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-3 text-xs text-slate-600">
              <h2 className="text-base font-bold text-slate-900">
                About PROBLEMTRACE
              </h2>
              <p>
                <strong>PROBLEMTRACE</strong> v1.0.0 — Intelligent Real-World Problem Discovery &amp; Solution Network.
              </p>
              <p>
                Support: support@problemtrace.org · Privacy Policy &amp; Terms of Service apply to all public problem briefs and verification records.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Account Confirmation Dialog */}
      {deleteDialogOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-bold">Confirm Account Deletion</h3>
            </div>
            <p className="text-xs text-slate-600">
              Type <strong>DELETE</strong> below to confirm deleting your profile data and signing out.
            </p>
            <input
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== "DELETE" || isDeletingAccount}
                className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold disabled:opacity-50"
              >
                {isDeletingAccount ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
