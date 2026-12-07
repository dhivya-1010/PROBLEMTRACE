"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, X, Upload } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import type { StoryGroupDto } from "@/lib/supabase/storyService";
import { StoryViewerModal } from "@/components/feed/StoryViewerModal";

interface StoriesBarProps {
  stories?: unknown[];
  profile?: unknown;
  openCreateModal?: () => void;
  onNavigateAction?: (v: string) => void;
  onSelectStory?: (story: unknown) => void;
}

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export function StoriesBar(_props: StoriesBarProps) {
  const { user, profile, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [groups, setGroups] = useState<StoryGroupDto[]>([]);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);

  const fetchStories = useCallback(async () => {
    if (!isAuthenticated) {
      setGroups([]);
      return;
    }
    try {
      const res = await fetch("/api/stories", { cache: "no-store" });
      const json = await res.json();
      if (json.ok && Array.isArray(json.data)) {
        setGroups(json.data);
      }
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) {
      showToast("Only image and video files are supported", "error");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      showToast("File size must be under 25 MB", "error");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || (isVideo ? "mp4" : "png");
      const filePath = `${user.id}/story-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("story-media")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        showToast(uploadError.message || "Failed to upload story media", "error");
        return;
      }

      const { data: publicData } = supabase.storage
        .from("story-media")
        .getPublicUrl(filePath);

      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaUrl: publicData.publicUrl,
          mediaType: isVideo ? "video" : "image",
          caption: caption.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!json.ok) {
        showToast(json.error || "Failed to create story", "error");
        return;
      }

      showToast("Story published (expires in 24h)", "success");
      setCaption("");
      setCreateOpen(false);
      await fetchStories();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to publish story",
        "error"
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs flex items-center gap-3 overflow-x-auto scrollbar-none">
        {/* Add Story Button */}
        {isAuthenticated && (
          <button
            onClick={() => setCreateOpen(true)}
            className="flex flex-col items-center gap-1.5 shrink-0 group"
          >
            <div className="relative w-14 h-14 rounded-full p-0.5 border-2 border-dashed border-teal-500 flex items-center justify-center bg-slate-50">
              <img
                src={
                  profile?.avatar ||
                  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80"
                }
                alt="Add Story"
                className="w-full h-full rounded-full object-cover opacity-80 group-hover:opacity-100 transition"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-teal-600 text-white flex items-center justify-center ring-2 ring-white">
                <Plus className="w-3 h-3" />
              </span>
            </div>
            <span className="text-[11px] font-semibold text-slate-700 max-w-[64px] truncate">
              Add Story
            </span>
          </button>
        )}

        {/* Active Story Groups */}
        {groups.map((group, idx) => (
          <button
            key={group.userId}
            onClick={() => setViewerIndex(idx)}
            className="flex flex-col items-center gap-1.5 shrink-0"
          >
            <div
              className={`w-14 h-14 rounded-full p-0.5 ${
                group.hasUnseen
                  ? "bg-gradient-to-tr from-teal-500 to-emerald-400"
                  : "bg-slate-200"
              }`}
            >
              <img
                src={group.authorAvatar}
                alt={group.authorName}
                className="w-full h-full rounded-full object-cover border-2 border-white"
              />
            </div>
            <span className="text-[11px] font-medium text-slate-700 max-w-[64px] truncate">
              {group.authorUsername}
            </span>
          </button>
        ))}
      </div>

      {/* Create Story Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Create 24h Story
              </h3>
              <button
                onClick={() => setCreateOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Optional caption..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
            />
            <label className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4 text-teal-400" />
              <span>
                {uploading ? "Uploading..." : "Select Image or Video (max 25MB)"}
              </span>
              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      {/* Story Viewer Modal */}
      {viewerIndex !== null && groups[viewerIndex] && (
        <StoryViewerModal
          groups={groups}
          initialGroupIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onStoriesUpdated={fetchStories}
        />
      )}
    </>
  );
}
