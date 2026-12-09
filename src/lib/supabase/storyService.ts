import { createClient } from "@/lib/supabase/server";
import { AppError } from "@/lib/utils/apiResponse";

export interface StoryDto {
  id: string;
  userId: string;
  mediaUrl: string;
  mediaType: "image" | "video";
  caption: string | null;
  createdAt: string;
  expiresAt: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  likesCount: number;
  isLiked: boolean;
  isViewed: boolean;
  viewsCount: number;
}

export interface StoryGroupDto {
  userId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  hasUnseen: boolean;
  stories: StoryDto[];
}

export interface StoryViewerDto {
  viewerId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  viewedAt: string;
  liked: boolean;
}

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80";

async function requireAuthenticatedUserId(): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new AppError("Authentication required", 401);
  }
  return data.user.id;
}

export const supabaseStoryService = {
  async listActiveStories(): Promise<StoryGroupDto[]> {
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();
    const nowIso = new Date().toISOString();

    const { data: stories, error } = await supabase
      .from("stories")
      .select(
        `
        id,
        user_id,
        media_url,
        media_type,
        caption,
        created_at,
        expires_at,
        author:profiles!stories_user_id_fkey (
          id,
          username,
          display_name,
          avatar_url
        )
      `
      )
      .gt("expires_at", nowIso)
      .order("created_at", { ascending: true });

    if (error) throw new AppError(error.message, 500);

    const storyIds = (stories || []).map((s) => s.id);
    if (storyIds.length === 0) return [];

    const [{ data: likesData }, { data: viewsData }] = await Promise.all([
      supabase
        .from("story_likes")
        .select("story_id, user_id")
        .in("story_id", storyIds),
      supabase
        .from("story_views")
        .select("story_id, viewer_id")
        .in("story_id", storyIds),
    ]);

    const likesByStory = new Map<string, Set<string>>();
    for (const l of likesData || []) {
      if (!likesByStory.has(l.story_id)) {
        likesByStory.set(l.story_id, new Set());
      }
      likesByStory.get(l.story_id)!.add(l.user_id);
    }

    const viewsByStory = new Map<string, Set<string>>();
    for (const v of viewsData || []) {
      if (!viewsByStory.has(v.story_id)) {
        viewsByStory.set(v.story_id, new Set());
      }
      viewsByStory.get(v.story_id)!.add(v.viewer_id);
    }

    const groupsMap = new Map<string, StoryGroupDto>();

    for (const row of stories || []) {
      const author = row.author as unknown as {
        id: string;
        username: string;
        display_name: string | null;
        avatar_url: string | null;
      } | null;

      const authorName =
        author?.display_name || author?.username || "Researcher";
      const authorUsername = author?.username || "researcher";
      const authorAvatar = author?.avatar_url || DEFAULT_AVATAR;

      const likeSet = likesByStory.get(row.id) || new Set<string>();
      const viewSet = viewsByStory.get(row.id) || new Set<string>();
      const isViewed = viewSet.has(userId);

      const dto: StoryDto = {
        id: row.id,
        userId: row.user_id,
        mediaUrl: row.media_url,
        mediaType: row.media_type as "image" | "video",
        caption: row.caption,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        authorName,
        authorUsername,
        authorAvatar,
        likesCount: likeSet.size,
        isLiked: likeSet.has(userId),
        isViewed,
        viewsCount: row.user_id === userId ? viewSet.size : 0,
      };

      if (!groupsMap.has(row.user_id)) {
        groupsMap.set(row.user_id, {
          userId: row.user_id,
          authorName,
          authorUsername,
          authorAvatar,
          hasUnseen: !isViewed,
          stories: [dto],
        });
      } else {
        const g = groupsMap.get(row.user_id)!;
        g.stories.push(dto);
        if (!isViewed) g.hasUnseen = true;
      }
    }

    return Array.from(groupsMap.values());
  },

  async createStory(input: {
    mediaUrl: string;
    mediaType: "image" | "video";
    caption?: string;
  }): Promise<StoryDto> {
    const userId = await requireAuthenticatedUserId();
    if (!input.mediaUrl?.trim()) {
      throw new AppError("mediaUrl is required", 400);
    }
    if (input.mediaType !== "image" && input.mediaType !== "video") {
      throw new AppError("mediaType must be image or video", 400);
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("stories")
      .insert({
        user_id: userId,
        media_url: input.mediaUrl.trim(),
        media_type: input.mediaType,
        caption: input.caption?.trim() || null,
        expires_at: expiresAt,
      })
      .select(
        `
        id,
        user_id,
        media_url,
        media_type,
        caption,
        created_at,
        expires_at,
        author:profiles!stories_user_id_fkey (
          id,
          username,
          display_name,
          avatar_url
        )
      `
      )
      .maybeSingle();

    if (error) throw new AppError(error.message, 400);
    if (!data) throw new AppError("Story could not be created or read back", 403);

    const author = data.author as unknown as {
      username: string;
      display_name: string | null;
      avatar_url: string | null;
    } | null;

    return {
      id: data.id,
      userId: data.user_id,
      mediaUrl: data.media_url,
      mediaType: data.media_type as "image" | "video",
      caption: data.caption,
      createdAt: data.created_at,
      expiresAt: data.expires_at,
      authorName: author?.display_name || author?.username || "Researcher",
      authorUsername: author?.username || "researcher",
      authorAvatar: author?.avatar_url || DEFAULT_AVATAR,
      likesCount: 0,
      isLiked: false,
      isViewed: true,
      viewsCount: 0,
    };
  },

  async deleteStory(storyId: string): Promise<void> {
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { data: existing, error: fetchError } = await supabase
      .from("stories")
      .select("id, user_id")
      .eq("id", storyId)
      .maybeSingle();

    if (fetchError) throw new AppError(fetchError.message, 500);
    if (!existing) throw new AppError("Story not found", 404);
    if (existing.user_id !== userId) {
      throw new AppError("You can only delete your own stories", 403);
    }

    const { error } = await supabase
      .from("stories")
      .delete()
      .eq("id", storyId)
      .eq("user_id", userId);

    if (error) throw new AppError(error.message, 400);
  },

  async recordView(storyId: string): Promise<void> {
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { error } = await supabase
      .from("story_views")
      .upsert(
        { story_id: storyId, viewer_id: userId },
        { onConflict: "story_id,viewer_id", ignoreDuplicates: true }
      );

    if (error) throw new AppError(error.message, 400);
  },

  async likeStory(storyId: string): Promise<{ likesCount: number }> {
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { error } = await supabase
      .from("story_likes")
      .insert({ story_id: storyId, user_id: userId });

    if (error && error.code !== "23505") {
      throw new AppError(error.message, 400);
    }

    const { count } = await supabase
      .from("story_likes")
      .select("id", { count: "exact", head: true })
      .eq("story_id", storyId);

    return { likesCount: count ?? 0 };
  },

  async unlikeStory(storyId: string): Promise<{ likesCount: number }> {
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { error } = await supabase
      .from("story_likes")
      .delete()
      .eq("story_id", storyId)
      .eq("user_id", userId);

    if (error) throw new AppError(error.message, 400);

    const { count } = await supabase
      .from("story_likes")
      .select("id", { count: "exact", head: true })
      .eq("story_id", storyId);

    return { likesCount: count ?? 0 };
  },

  async getStoryViewers(storyId: string): Promise<StoryViewerDto[]> {
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { data: story, error: storyError } = await supabase
      .from("stories")
      .select("id, user_id")
      .eq("id", storyId)
      .maybeSingle();

    if (storyError) throw new AppError(storyError.message, 500);
    if (!story) throw new AppError("Story not found", 404);
    if (story.user_id !== userId) {
      throw new AppError("Only the story owner can view the viewer list", 403);
    }

    const [{ data: views, error: viewsError }, { data: likes }] =
      await Promise.all([
        supabase
          .from("story_views")
          .select(
            `
            viewer_id,
            viewed_at,
            viewer:profiles!story_views_viewer_id_fkey (
              id,
              username,
              display_name,
              avatar_url
            )
          `
          )
          .eq("story_id", storyId)
          .order("viewed_at", { ascending: false }),
        supabase
          .from("story_likes")
          .select("user_id")
          .eq("story_id", storyId),
      ]);

    if (viewsError) throw new AppError(viewsError.message, 500);

    const likedSet = new Set((likes || []).map((l) => l.user_id));

    return (views || []).map((v) => {
      const profile = v.viewer as unknown as {
        username: string;
        display_name: string | null;
        avatar_url: string | null;
      } | null;

      return {
        viewerId: v.viewer_id,
        username: profile?.username || "researcher",
        displayName:
          profile?.display_name || profile?.username || "Researcher",
        avatarUrl: profile?.avatar_url || DEFAULT_AVATAR,
        viewedAt: v.viewed_at,
        liked: likedSet.has(v.viewer_id),
      };
    });
  },
};
