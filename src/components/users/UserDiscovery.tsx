"use client";

import React, { useEffect, useState } from "react";
import { Search, Users2 } from "lucide-react";
import { UserProfile, UserRecord } from "@/types";
import { apiGetUserSuggestions, apiSearchUsers } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toast";

interface UserDiscoveryProps {
  viewer: UserProfile;
  users: UserRecord[];
  onViewProfile: (userId: string) => void;
  onToggleFollow: (user: UserRecord) => Promise<void>;
}

export function UserDiscovery({ viewer, users, onViewProfile, onToggleFollow }: UserDiscoveryProps) {
  const { showToast } = useToast();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        setIsLoading(true);
        const found = query.trim()
          ? await apiSearchUsers(query, viewer.id)
          : await apiGetUserSuggestions(viewer.id || "");
        if (active) setResults(found);
      } catch (error) {
        if (active) showToast(error instanceof Error ? error.message : "Could not load users", "error");
      } finally {
        if (active) setIsLoading(false);
      }
    }, query.trim() ? 250 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, viewer.id, showToast]);

  const usersById = new Map(users.map((user) => [user.id, user]));

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2 text-slate-900">
          <Users2 className="h-5 w-5 text-teal-600" />
          <h1 className="text-lg font-bold">Find Researchers</h1>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Search profiles by name, username, skills, or interests.
        </p>
        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people, skills, or interests..."
            aria-label="Search users"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-teal-500"
          />
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        {isLoading && results.length === 0 ? (
          [1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-slate-200 bg-white p-4 animate-pulse"
            />
          ))
        ) : (
        results.map((result) => {
          const user = usersById.get(result.id) || result;
          const isFollowing = Boolean(user.isFollowing);
          return (
            <article key={user.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-start gap-3">
                <button type="button" onClick={() => onViewProfile(user.id)} aria-label={`View ${user.name}'s profile`}>
                  <img
                    src={user.avatar || undefined}
                    alt={user.name}
                    className="h-12 w-12 rounded-full bg-slate-100 object-cover"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onViewProfile(user.id)} className="block truncate text-left text-sm font-bold text-slate-900 hover:text-teal-700">
                    {user.displayName || user.name}
                  </button>
                  <p className="truncate text-xs text-slate-500">@{user.username || user.handle.replace(/^@/, "")}</p>
                </div>
                {user.id !== viewer.id && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await onToggleFollow(user);
                      } catch (error) {
                        showToast(error instanceof Error ? error.message : "Could not update follow", "error");
                      }
                    }}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      isFollowing ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-slate-900 text-white hover:bg-slate-800"
                    }`}
                  >
                    {isFollowing ? "Following" : "Follow"}
                  </button>
                )}
              </div>
              <p className="mt-3 line-clamp-2 min-h-8 text-xs leading-relaxed text-slate-600">{user.bio || "No bio added yet."}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[...user.skills, ...(user.interests || [])].slice(0, 5).map((tag) => (
                  <span key={tag} className="rounded-md bg-teal-50 px-2 py-1 text-[10px] font-medium text-teal-800">{tag}</span>
                ))}
              </div>
              <div className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                {user.followersCount} followers · {user.problemsCount} problem briefs
              </div>
            </article>
          );
        }))}
      </div>
      {!isLoading && results.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          {query.trim() ? "No researchers match this search." : "No suggestions available yet."}
        </div>
      )}
      {isLoading && <p className="py-5 text-center text-xs text-slate-500">Loading researchers...</p>}
    </section>
  );
}
