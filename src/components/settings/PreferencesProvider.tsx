"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/components/auth/AuthProvider";

export type ThemeMode = "light" | "dark" | "system";
export type AccentColor = "teal" | "indigo" | "emerald" | "amber" | "rose";
export type FontFamily = "system" | "inter" | "roboto" | "poppins";
export type FontSize = "small" | "medium" | "large";
export type LayoutDensity = "compact" | "comfortable";
export type LanguageCode = "en" | "ta";
export type ProfileVisibility = "public" | "followers" | "private";

export interface UserPreferences {
  theme: ThemeMode;
  accentColor: AccentColor;
  fontFamily: FontFamily;
  fontSize: FontSize;
  layoutDensity: LayoutDensity;
  reducedMotion: boolean;
  highContrast: boolean;
  language: LanguageCode;
  notifLikes: boolean;
  notifComments: boolean;
  notifFollows: boolean;
  notifMessages: boolean;
  notifEmail: boolean;
  profileVisibility: ProfileVisibility;
  allowFollows: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: "light",
  accentColor: "teal",
  fontFamily: "system",
  fontSize: "medium",
  layoutDensity: "comfortable",
  reducedMotion: false,
  highContrast: false,
  language: "en",
  notifLikes: true,
  notifComments: true,
  notifFollows: true,
  notifMessages: true,
  notifEmail: false,
  profileVisibility: "public",
  allowFollows: true,
};

const STORAGE_KEY = "problemtrace_preferences_v1";

const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: {
    "settings.title": "Settings Center",
    "settings.subtitle":
      "Manage appearance, account security, notifications, privacy, language, and data.",
    "settings.save": "Save Preferences",
    "settings.reset": "Reset to Defaults",
    "settings.unsaved": "You have unsaved changes",
  },
  ta: {
    "settings.title": "அமைப்புகள் மையம்",
    "settings.subtitle":
      "தோற்றம், கணக்கு பாதுகாப்பு, அறிவிப்புகள், தனியுரிமை, மொழி மற்றும் தரவை நிர்வகிக்கவும்.",
    "settings.save": "விருப்பங்களை சேமி",
    "settings.reset": "இயல்புநிலைக்கு மீட்டமை",
    "settings.unsaved": "சேமிக்கப்படாத மாற்றங்கள் உள்ளன",
  },
};

interface PreferencesContextValue {
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  resetPreferences: () => Promise<void>;
  clearLocalPreferences: () => void;
  t: (key: string) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(
  undefined
);

function applyPreferencesToDom(prefs: UserPreferences) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  const resolvedTheme =
    prefs.theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : prefs.theme;

  root.setAttribute("data-theme", resolvedTheme);
  root.setAttribute("data-accent", prefs.accentColor);
  root.setAttribute("data-font", prefs.fontFamily);
  root.setAttribute("data-font-size", prefs.fontSize);
  root.setAttribute("data-density", prefs.layoutDensity);
  root.setAttribute("data-reduced-motion", String(prefs.reducedMotion));
  root.setAttribute("data-high-contrast", String(prefs.highContrast));
  root.lang = prefs.language;
}

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, user } = useAuth();
  const [preferences, setPreferences] =
    useState<UserPreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UserPreferences>;
        const merged = { ...DEFAULT_PREFERENCES, ...parsed };
        setPreferences(merged);
        applyPreferencesToDom(merged);
      } else {
        applyPreferencesToDom(DEFAULT_PREFERENCES);
      }
    } catch {
      applyPreferencesToDom(DEFAULT_PREFERENCES);
    }
  }, []);

  useEffect(() => {
    applyPreferencesToDom(preferences);
    if (preferences.theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => applyPreferencesToDom(preferences);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [preferences]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/preferences", { cache: "no-store" });
        const json = await res.json();
        if (!active || !json.ok || !json.data) return;
        const d = json.data as Record<string, unknown>;
        const synced: UserPreferences = {
          theme: (d.theme as ThemeMode) || DEFAULT_PREFERENCES.theme,
          accentColor:
            (d.accent_color as AccentColor) || DEFAULT_PREFERENCES.accentColor,
          fontFamily:
            (d.font_family as FontFamily) || DEFAULT_PREFERENCES.fontFamily,
          fontSize: (d.font_size as FontSize) || DEFAULT_PREFERENCES.fontSize,
          layoutDensity:
            (d.layout_density as LayoutDensity) ||
            DEFAULT_PREFERENCES.layoutDensity,
          reducedMotion: Boolean(d.reduced_motion),
          highContrast: Boolean(d.high_contrast),
          language: (d.language as LanguageCode) || DEFAULT_PREFERENCES.language,
          notifLikes: d.notif_likes !== false,
          notifComments: d.notif_comments !== false,
          notifFollows: d.notif_follows !== false,
          notifMessages: d.notif_messages !== false,
          notifEmail: Boolean(d.notif_email),
          profileVisibility:
            (d.profile_visibility as ProfileVisibility) ||
            DEFAULT_PREFERENCES.profileVisibility,
          allowFollows: d.allow_follows !== false,
        };
        setPreferences(synced);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(synced));
      } catch {
        // keep local preferences
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.id]);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const next = { ...preferences, ...patch };
      setPreferences(next);
      applyPreferencesToDom(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      if (isAuthenticated) {
        await fetch("/api/preferences", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        });
      }
    },
    [preferences, isAuthenticated]
  );

  const resetPreferences = useCallback(async () => {
    await updatePreferences(DEFAULT_PREFERENCES);
  }, [updatePreferences]);

  const clearLocalPreferences = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setPreferences(DEFAULT_PREFERENCES);
    applyPreferencesToDom(DEFAULT_PREFERENCES);
  }, []);

  const t = useCallback(
    (key: string) =>
      TRANSLATIONS[preferences.language]?.[key] ||
      TRANSLATIONS.en[key] ||
      key,
    [preferences.language]
  );

  const value = useMemo(
    () => ({
      preferences,
      updatePreferences,
      resetPreferences,
      clearLocalPreferences,
      t,
    }),
    [
      preferences,
      updatePreferences,
      resetPreferences,
      clearLocalPreferences,
      t,
    ]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within a PreferencesProvider");
  }
  return ctx;
}
