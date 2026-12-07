"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Heart,
  Eye,
  Trash2,
  Pause,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import type { StoryGroupDto, StoryViewerDto } from "@/lib/supabase/storyService";

interface StoryViewerModalProps {
  groups: StoryGroupDto[];
  initialGroupIndex: number;
  onClose: () => void;
  onStoriesUpdated: () => void;
}

export function StoryViewerModal({
  groups,
  initialGroupIndex,
  onClose,
  onStoriesUpdated,
}: StoryViewerModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [storyIdx, setStoryIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [heartPulse, setHeartPulse] = useState(false);

  const [showViewers, setShowViewers] = useState(false);
  const [viewers, setViewers] = useState<StoryViewerDto[]>([]);
  const [loadingViewers, setLoadingViewers] = useState(false);

  const recordedViewsRef = useRef<Set<string>>(new Set());

  const currentGroup = groups[groupIdx];
  const currentStory = currentGroup?.stories[storyIdx];
  const isOwner = Boolean(user?.id && currentStory?.userId === user.id);

  useEffect(() => {
    if (!currentStory) return;
    setLikesCount(currentStory.likesCount);
    setIsLiked(currentStory.isLiked);
    setProgress(0);
    setShowViewers(false);

    if (!recordedViewsRef.current.has(currentStory.id)) {
      recordedViewsRef.current.add(currentStory.id);
      fetch(`/api/stories/${currentStory.id}/view`, { method: "POST" }).catch(
        () => {}
      );
    }
  }, [currentStory]);

  const handleNext = useCallback(() => {
    if (!currentGroup) {
      onClose();
      return;
    }
    if (storyIdx < currentGroup.stories.length - 1) {
      setStoryIdx((s) => s + 1);
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((g) => g + 1);
      setStoryIdx(0);
    } else {
      onClose();
    }
  }, [currentGroup, storyIdx, groupIdx, groups.length, onClose]);

  const handlePrev = useCallback(() => {
    if (storyIdx > 0) {
      setStoryIdx((s) => s - 1);
    } else if (groupIdx > 0) {
      const prevGroup = groups[groupIdx - 1];
      setGroupIdx((g) => g - 1);
      setStoryIdx(Math.max(0, (prevGroup?.stories.length || 1) - 1));
    }
  }, [storyIdx, groupIdx, groups]);

  useEffect(() => {
    if (!currentStory || isPaused || showViewers) return;
    if (currentStory.mediaType === "video") return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + 2;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [currentStory, isPaused, showViewers, handleNext]);

  const handleToggleLike = async () => {
    if (!currentStory) return;
    const prevLiked = isLiked;
    const prevCount = likesCount;

    setIsLiked(!prevLiked);
    setLikesCount(prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1);
    setHeartPulse(true);
    setTimeout(() => setHeartPulse(false), 300);

    try {
      const res = await fetch(`/api/stories/${currentStory.id}/like`, {
        method: prevLiked ? "DELETE" : "POST",
      });
      const json = await res.json();
      if (!json.ok) {
        setIsLiked(prevLiked);
        setLikesCount(prevCount);
        showToast(json.error || "Failed to update like", "error");
      } else if (typeof json.data?.likesCount === "number") {
        setLikesCount(json.data.likesCount);
      }
    } catch {
      setIsLiked(prevLiked);
      setLikesCount(prevCount);
    }
  };

  const handleOpenViewers = async () => {
    if (!currentStory || !isOwner) return;
    setShowViewers(true);
    setLoadingViewers(true);
    try {
      const res = await fetch(`/api/stories/${currentStory.id}/viewers`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.ok && Array.isArray(json.data)) {
        setViewers(json.data);
      }
    } finally {
      setLoadingViewers(false);
    }
  };

  const handleDeleteStory = async () => {
    if (!currentStory || !isOwner) return;
    try {
      const res = await fetch(`/api/stories/${currentStory.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.ok) {
        showToast("Story deleted", "info");
        onStoriesUpdated();
        onClose();
      } else {
        showToast(json.error || "Failed to delete story", "error");
      }
    } catch {
      showToast("Failed to delete story", "error");
    }
  };

  if (!currentGroup || !currentStory) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-0 sm:p-4 select-none"
      onMouseDown={() => setIsPaused(true)}
      onMouseUp={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      <div className="relative w-full max-w-md h-full sm:h-[85vh] bg-slate-950 sm:rounded-3xl overflow-hidden flex flex-col justify-between border border-slate-800 shadow-2xl">
        {/* Progress Bars */}
        <div className="absolute top-3 inset-x-3 z-20 flex gap-1">
          {currentGroup.stories.map((s, idx) => (
            <div
              key={s.id}
              className="flex-1 h-1 bg-white/25 rounded-full overflow-hidden"
            >
              <div
                className="h-full bg-teal-400 transition-all duration-100"
                style={{
                  width:
                    idx < storyIdx
                      ? "100%"
                      : idx === storyIdx
                      ? `${progress}%`
                      : "0%",
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="relative z-20 pt-7 px-4 pb-3 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent">
          <div className="flex items-center gap-2.5">
            <img
              src={currentGroup.authorAvatar}
              alt={currentGroup.authorName}
              className="w-9 h-9 rounded-full object-cover border border-white/30"
            />
            <div>
              <p className="text-xs font-bold text-white">
                {currentGroup.authorName}
              </p>
              <p className="text-[10px] text-slate-300">
                @{currentGroup.authorUsername}
              </p>
            </div>
            {isPaused && (
              <span className="ml-2 px-1.5 py-0.5 rounded bg-black/50 text-[10px] text-white inline-flex items-center gap-1">
                <Pause className="w-3 h-3" /> Paused
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isOwner && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteStory();
                }}
                aria-label="Delete Story"
                className="p-1.5 rounded-full bg-black/40 text-rose-400 hover:bg-black/70"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Close Story"
              className="p-1.5 rounded-full bg-black/40 text-white hover:bg-black/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Media */}
        <div className="flex-1 relative flex items-center justify-center overflow-hidden">
          {currentStory.mediaType === "video" ? (
            <video
              src={currentStory.mediaUrl}
              autoPlay
              playsInline
              onEnded={handleNext}
              className="w-full h-full object-contain"
            />
          ) : (
            <img
              src={currentStory.mediaUrl}
              alt={currentStory.caption || "Story"}
              className="w-full h-full object-contain"
            />
          )}

          {/* Prev / Next Tap Zones */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            aria-label="Previous Story"
            className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/30 text-white hover:bg-black/60"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            aria-label="Next Story"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/30 text-white hover:bg-black/60"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Footer */}
        <div className="relative z-20 p-4 bg-gradient-to-t from-black/80 to-transparent space-y-2">
          {currentStory.caption && (
            <p className="text-xs text-white/95">{currentStory.caption}</p>
          )}
          <div className="flex items-center justify-between">
            {isOwner ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenViewers();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full"
              >
                <Eye className="w-3.5 h-3.5 text-teal-400" />
                <span>{currentStory.viewsCount} views</span>
              </button>
            ) : (
              <div />
            )}

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleToggleLike();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full"
            >
              <Heart
                className={`w-4 h-4 transition-transform ${
                  isLiked ? "fill-rose-500 text-rose-500" : "text-white"
                } ${heartPulse ? "scale-125" : ""}`}
              />
              <span>{likesCount}</span>
            </button>
          </div>
        </div>

        {/* Owner Viewers Drawer */}
        {showViewers && isOwner && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 bottom-0 z-30 bg-slate-900 border-t border-slate-800 rounded-t-2xl p-4 max-h-[60%] overflow-y-auto space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-white">
                Viewers ({viewers.length})
              </h3>
              <button
                onClick={() => setShowViewers(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {loadingViewers ? (
              <p className="text-xs text-slate-400">Loading viewers...</p>
            ) : viewers.length === 0 ? (
              <p className="text-xs text-slate-400">No views yet.</p>
            ) : (
              <div className="space-y-2">
                {viewers.map((v) => (
                  <div
                    key={v.viewerId}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <img
                        src={v.avatarUrl}
                        alt={v.displayName}
                        className="w-7 h-7 rounded-full object-cover"
                      />
                      <div>
                        <p className="font-semibold text-white">
                          {v.displayName}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          @{v.username}
                        </p>
                      </div>
                    </div>
                    {v.liked && (
                      <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
