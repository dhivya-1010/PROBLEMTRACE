"use client";

import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  Award,
  Users2,
  Sparkles,
  ExternalLink,
  Check,
  Compass,
  ArrowRight,
  Search
} from "lucide-react";
import {
  mockRecommendedSolutions
} from "@/data/mockData";
import { PostItem, UserProfile } from "@/types";
import { useToast } from "@/components/ui/Toast";
import {
  apiFollowUser,
  apiGetSuggestedUsers,
  apiGetTrendingProblems,
  apiSearchUsers,
  apiUnfollowUser,
} from "@/lib/api/client";

interface RightSidebarProps {
  profile: UserProfile;
  setActiveView: (view: string) => void;
  onSelectTag?: (tag: string) => void;
  onViewProfile?: (userId: string) => void;
  onFollowChange?: (targetUserId: string, isFollowing: boolean) => void;
}

export function RightSidebar({
  profile,
  setActiveView,
  onSelectTag,
  onViewProfile,
  onFollowChange,
}: RightSidebarProps) {
  const { showToast } = useToast();
  const [builders, setBuilders] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [trendingProblems, setTrendingProblems] = useState<(PostItem & { trendingScore: number })[]>([]);

  useEffect(() => {
    let active = true;
    apiGetTrendingProblems(profile.id, 4)
      .then((res) => {
        if (active) setTrendingProblems(res.items);
      })
      .catch(() => {
        if (active) setTrendingProblems([]);
      });
    return () => {
      active = false;
    };
  }, [profile.id]);

  useEffect(() => {
    let active = true;
    async function loadUsers() {
      if (!profile.id) return;
      try {
        setIsSearchingUsers(true);
        const results = userSearch.trim()
          ? await apiSearchUsers(userSearch.trim(), profile.id)
          : await apiGetSuggestedUsers(profile.id, 4);
        if (active) {
          setBuilders(results.filter((u) => u.id !== profile.id));
        }
      } catch {
        if (active) setBuilders([]);
      } finally {
        if (active) setIsSearchingUsers(false);
      }
    }
    const timer = setTimeout(loadUsers, userSearch.trim() ? 200 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [profile.id, userSearch]);

  const toggleFollow = async (targetUser: UserProfile) => {
    if (!profile.id || !targetUser.id) return;
    const wasFollowing = Boolean(targetUser.isFollowing);

    setBuilders((prev) =>
      prev.map((b) =>
        b.id === targetUser.id ? { ...b, isFollowing: !wasFollowing } : b
      )
    );

    try {
      if (wasFollowing) {
        await apiUnfollowUser(targetUser.id, profile.id);
      } else {
        await apiFollowUser(targetUser.id, profile.id);
      }
      onFollowChange?.(targetUser.id, !wasFollowing);
      showToast(
        !wasFollowing
          ? `You are now following ${targetUser.name}`
          : `Unfollowed ${targetUser.name}`,
        "info"
      );
    } catch (err) {
      setBuilders((prev) =>
        prev.map((b) =>
          b.id === targetUser.id ? { ...b, isFollowing: wasFollowing } : b
        )
      );
      showToast(
        err instanceof Error ? err.message : "Failed to update follow status",
        "error"
      );
    }
  };

  const communities = [
    { name: "CleanEnergy Hardware", members: "4.2k researchers", tag: "Energy" },
    { name: "Marine & Robotics Commons", members: "1.8k engineers", tag: "Robotics" },
    { name: "Semiconductor Decarbonization", members: "950 specialists", tag: "Semiconductors" },
    { name: "Bio-Composite Packaging", members: "2.6k material scientists", tag: "Materials" },
  ];

  return (
    <aside className="hidden xl:block w-80 2xl:w-88 pl-6 py-6 space-y-6 select-none">
      {/* Current User Quick Snapshot */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div
          onClick={() => setActiveView("profile")}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <img
            src={profile.avatar}
            alt={profile.name}
            className="w-11 h-11 rounded-full object-cover ring-2 ring-teal-500/30 group-hover:ring-teal-500 transition"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition">
                {profile.name}
              </span>
            </div>
            <span className="text-xs text-slate-500 block">{profile.handle}</span>
          </div>
        </div>
        <button
          onClick={() => setActiveView("profile")}
          className="text-xs font-semibold text-teal-600 hover:text-teal-700 transition"
        >
          View Profile
        </button>
      </div>

      {/* Suggested Builders */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5 text-slate-700">
            <Users2 className="w-4 h-4 text-teal-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Suggested Builders
            </h3>
          </div>
          <button
            onClick={() => setActiveView("explore")}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 transition"
          >
            See All
          </button>
        </div>

        <div className="relative mb-3">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search researchers, skills, interests..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
          />
        </div>

        <div className="space-y-3">
          {isSearchingUsers && builders.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">Finding researchers...</p>
          ) : builders.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">No matching researchers found.</p>
          ) : (
            builders.map((builder) => (
              <div
                key={builder.id}
                className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-white transition border border-transparent hover:border-slate-200"
              >
                <div
                  onClick={() => builder.id && onViewProfile?.(builder.id)}
                  className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                >
                  <img
                    src={builder.avatar}
                    alt={builder.name}
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate hover:text-teal-700 transition">
                      {builder.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {builder.handle} · {builder.skills[0] || builder.role}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => toggleFollow(builder)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg shrink-0 transition ${
                    builder.isFollowing
                      ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      : "bg-slate-900 text-white hover:bg-slate-800 shadow-sm"
                  }`}
                >
                  {builder.isFollowing ? "Following" : "Follow"}
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Trending Problems */}
      <div className="pt-2 border-t border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-teal-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Trending Problems
            </h3>
          </div>
          <button
            onClick={() => setActiveView("problems")}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 transition"
          >
            Explore
          </button>
        </div>

        <div className="space-y-2.5">
          {trendingProblems.map((item, idx) => (
            <div
              key={item.id}
              onClick={() => {
                if (onSelectTag) onSelectTag(item.skills[0] || item.category);
                setActiveView("problems");
              }}
              className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-teal-500/40 cursor-pointer transition shadow-2xs group"
            >
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-semibold text-teal-700">{item.skills[0] || item.category}</span>
                <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                  #{idx + 1} Trending
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-800 mt-1 line-clamp-1 group-hover:text-teal-700 transition">
                {item.title}
              </p>
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className="text-teal-600 font-medium">
                  {item.likesCount} likes · {item.comments.length} comments
                </span>
                <span className="text-slate-400">Score {item.trendingScore}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Solutions */}
      <div className="pt-2 border-t border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-teal-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              CDEV Recommended
            </h3>
          </div>
          <button
            onClick={() => setActiveView("cdev")}
            className="text-xs font-semibold text-teal-600 hover:text-teal-700 transition"
          >
            Analysis →
          </button>
        </div>

        <div className="space-y-2.5">
          {mockRecommendedSolutions.map((sol) => (
            <div
              key={sol.id}
              onClick={() => setActiveView("cdev")}
              className="p-3 rounded-xl bg-slate-900 text-white cursor-pointer hover:bg-slate-800 transition shadow-sm group"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-teal-400 font-bold">{sol.matchScore}% Match</span>
                <span className="text-slate-400">{sol.year}</span>
              </div>
              <p className="text-xs font-semibold text-slate-100 mt-1 line-clamp-1 group-hover:text-teal-300 transition">
                {sol.title}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{sol.domain}</p>
              <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                <span>{sol.proofCount} Validated Proofs</span>
                <span className="text-teal-300 font-medium flex items-center gap-1">
                  Inspect <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Communities */}
      <div className="pt-2 border-t border-slate-200">
        <div className="flex items-center gap-1.5 mb-3">
          <Compass className="w-4 h-4 text-teal-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Active Communities
          </h3>
        </div>

        <div className="space-y-2">
          {communities.map((comm) => (
            <div
              key={comm.name}
              onClick={() => {
                if (onSelectTag) onSelectTag(comm.tag);
                showToast(`Filtered feed by #${comm.tag}`, "info");
              }}
              className="flex items-center justify-between p-2 rounded-xl hover:bg-white cursor-pointer transition border border-transparent hover:border-slate-200"
            >
              <div>
                <p className="text-xs font-semibold text-slate-800 hover:text-teal-700 transition">
                  {comm.name}
                </p>
                <p className="text-[11px] text-slate-500">{comm.members}</p>
              </div>
              <span className="text-xs font-medium text-teal-600">Join</span>
            </div>
          ))}
        </div>
      </div>

      {/* Micro Footer */}
      <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-400 leading-relaxed">
        <p>© 2026 PROBLEMTRACE · Every Problem Has a History.</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-[11px] text-slate-500">
          <span className="hover:text-slate-800 cursor-pointer">CDEV Protocol</span>
          <span>·</span>
          <span className="hover:text-slate-800 cursor-pointer">Verification Standards</span>
          <span>·</span>
          <span className="hover:text-slate-800 cursor-pointer">Patent Lineage</span>
          <span>·</span>
          <span className="hover:text-slate-800 cursor-pointer">Open Research</span>
        </div>
      </div>
    </aside>
  );
}

