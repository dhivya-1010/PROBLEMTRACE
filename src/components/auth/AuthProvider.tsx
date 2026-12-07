"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { UserProfile } from "@/types";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=240&auto=format&fit=crop&q=80";

function mapDbProfile(row: Record<string, unknown>): UserProfile {
  const username = String(row.username || "researcher");
  const displayName = String(row.display_name || username);
  return {
    id: String(row.id),
    userCode: row.user_code ? String(row.user_code) : undefined,
    name: displayName,
    displayName,
    username,
    handle: `@${username}`,
    avatar: row.avatar_url ? String(row.avatar_url) : DEFAULT_AVATAR,
    role: String(row.role || "Research Contributor"),
    institution: String(row.institution || "Independent Commons"),
    bio: String(row.bio || ""),
    location: String(row.location || "Global Commons"),
    github: String(row.github_url || ""),
    linkedin: String(row.linkedin_url || ""),
    skills: Array.isArray(row.skills) ? row.skills.map(String) : [],
    interests: Array.isArray(row.interests) ? row.interests.map(String) : [],
    verified: Boolean(row.verified),
    followersCount: 0,
    followingCount: 0,
    problemsCount: 0,
    projectsCount: 0,
    solutionsCount: 0,
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const loadedUserIdRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);

  const loadProfileForUser = useCallback(
    async (authUser: User | null, force = false) => {
      const requestId = ++requestIdRef.current;

      if (!authUser) {
        loadedUserIdRef.current = null;
        setProfile(null);
        return;
      }

      if (!force && loadedUserIdRef.current === authUser.id) {
        return;
      }

      if (loadedUserIdRef.current !== authUser.id) {
        loadedUserIdRef.current = null;
        setProfile(null);
      }

      const [{ data, error }, { count: followersCount }, { count: followingCount }] =
        await Promise.all([
          supabase.from("profiles").select("*").eq("id", authUser.id).maybeSingle(),
          supabase
            .from("follows")
            .select("*", { count: "exact", head: true })
            .eq("following_id", authUser.id),
          supabase
            .from("follows")
            .select("*", { count: "exact", head: true })
            .eq("follower_id", authUser.id),
        ]);

      if (requestId !== requestIdRef.current) {
        return;
      }

      if (!error && data) {
        loadedUserIdRef.current = authUser.id;
        const mapped = mapDbProfile(data as Record<string, unknown>);
        mapped.followersCount = followersCount ?? 0;
        mapped.followingCount = followingCount ?? 0;
        if (process.env.NODE_ENV === "development") {
          console.debug("[AuthProvider] Identity trace", {
            authUserId: authUser.id,
            loadedProfileId: mapped.id,
            match: authUser.id === mapped.id,
          });
        }
        setProfile(mapped);
      } else {
        loadedUserIdRef.current = authUser.id;
        const metaUsername = String(
          authUser.user_metadata?.username ||
            authUser.email?.split("@")[0] ||
            "researcher"
        );
        const metaName = String(
          authUser.user_metadata?.display_name ||
            authUser.user_metadata?.full_name ||
            metaUsername
        );
        setProfile({
          id: authUser.id,
          name: metaName,
          displayName: metaName,
          username: metaUsername,
          handle: `@${metaUsername}`,
          avatar: DEFAULT_AVATAR,
          role: "Research Contributor",
          institution: "Independent Commons",
          bio: "",
          location: "Global Commons",
          github: "",
          linkedin: "",
          skills: [],
          interests: [],
          verified: false,
          followersCount: 0,
          followingCount: 0,
          problemsCount: 0,
          projectsCount: 0,
          solutionsCount: 0,
        });
      }
    },
    [supabase]
  );

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();
        if (!active) return;
        setUser(currentUser);
        await loadProfileForUser(currentUser);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event) => {
      if (!active) return;

      if (event === "SIGNED_OUT") {
        requestIdRef.current += 1;
        loadedUserIdRef.current = null;
        setUser(null);
        setProfile(null);
        setIsLoading(false);
        return;
      }

      const {
        data: { user: verifiedUser },
      } = await supabase.auth.getUser();
      if (!active) return;

      setUser(verifiedUser);
      await loadProfileForUser(verifiedUser, event === "SIGNED_IN");
      if (active) setIsLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase, loadProfileForUser]);

  const signOut = useCallback(async () => {
    requestIdRef.current += 1;
    loadedUserIdRef.current = null;
    setUser(null);
    setProfile(null);
    await supabase.auth.signOut();
  }, [supabase]);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadProfileForUser(user, true);
    }
  }, [user, loadProfileForUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      isLoading,
      isAuthenticated: Boolean(user),
      signOut,
      refreshProfile,
    }),
    [user, profile, isLoading, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
