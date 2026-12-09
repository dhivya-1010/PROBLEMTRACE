import { createClient } from "@/lib/supabase/server";
import { AppError } from "@/lib/utils/apiResponse";
import { formatRelativeTime } from "@/lib/utils/formatTime";
import type { BookmarkRecord, CommentItem, LikeRecord } from "@/types";

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80";

interface SupabaseCommentRow {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author?: {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
    role: string | null;
  } | null;
}

const COMMENT_SELECT = `
  id,
  post_id,
  author_id,
  content,
  created_at,
  updated_at,
  author:profiles!comments_author_id_fkey (
    id,
    username,
    display_name,
    avatar_url,
    role
  )
`;

function mapCommentRow(row: SupabaseCommentRow): CommentItem {
  const authorName =
    row.author?.display_name || row.author?.username || "Unknown Researcher";
  const authorHandle = row.author?.username
    ? `@${row.author.username.replace(/^@/, "")}`
    : "@unknown";

  return {
    id: row.id,
    postId: row.post_id,
    authorId: row.author_id,
    author: authorName,
    handle: authorHandle,
    avatar: row.author?.avatar_url || DEFAULT_AVATAR,
    role: row.author?.role || "Researcher",
    text: row.content,
    timestamp: formatRelativeTime(row.created_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    likes: 0,
  };
}

async function requireAuthenticatedUserId(): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new AppError("Authentication required", 401);
  }

  const user = data.user;
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (!existingProfile) {
    const baseUsername = String(
      user.user_metadata?.username ||
        user.email?.split("@")[0] ||
        `user_${user.id.slice(0, 8)}`
    )
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "_")
      .slice(0, 22);
    const safeUsername =
      baseUsername.length >= 3
        ? `${baseUsername}_${user.id.slice(0, 4)}`
        : `user_${user.id.slice(0, 8)}`;
    const displayName = String(
      user.user_metadata?.display_name ||
        user.user_metadata?.full_name ||
        safeUsername
    );

    const { error: insertProfileError } = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        username: safeUsername,
        display_name: displayName,
      });

    if (insertProfileError && insertProfileError.code !== "23505") {
      throw new AppError(
        "Authenticated user does not have a profile record",
        409
      );
    }
  }

  return user.id;
}

export const supabaseEngagementService = {
  // ---------------- LIKES ----------------
  async getLikes(filter: {
    postId?: string;
    userId?: string;
  }): Promise<LikeRecord[]> {
    const supabase = await createClient();
    let query = supabase
      .from("likes")
      .select("id, post_id, user_id, created_at");

    if (filter.postId) query = query.eq("post_id", filter.postId);
    if (filter.userId) query = query.eq("user_id", filter.userId);

    const { data, error } = await query;
    if (error) throw new AppError(error.message, 500);

    return (data || []).map((row) => ({
      id: row.id,
      postId: row.post_id,
      userId: row.user_id,
      createdAt: row.created_at,
    }));
  },

  async likePost(postId: string): Promise<{
    postId: string;
    userId: string;
    likesCount: number;
    isLiked: boolean;
  }> {
    if (!postId) throw new AppError("postId is required", 400);
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { error: insertError } = await supabase
      .from("likes")
      .insert({ post_id: postId, user_id: userId });

    if (insertError && insertError.code !== "23505") {
      throw new AppError(insertError.message, 400);
    }

    const { count, error: countError } = await supabase
      .from("likes")
      .select("id", { count: "exact", head: true })
      .eq("post_id", postId);

    if (countError) throw new AppError(countError.message, 500);

    return {
      postId,
      userId,
      likesCount: count ?? 0,
      isLiked: true,
    };
  },

  async unlikePost(postId: string): Promise<{
    postId: string;
    userId: string;
    likesCount: number;
    isLiked: boolean;
  }> {
    if (!postId) throw new AppError("postId is required", 400);
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { error: deleteError } = await supabase
      .from("likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", userId);

    if (deleteError) throw new AppError(deleteError.message, 400);

    const { count, error: countError } = await supabase
      .from("likes")
      .select("id", { count: "exact", head: true })
      .eq("post_id", postId);

    if (countError) throw new AppError(countError.message, 500);

    return {
      postId,
      userId,
      likesCount: count ?? 0,
      isLiked: false,
    };
  },

  // ---------------- COMMENTS ----------------
  async listComments(postId?: string): Promise<CommentItem[]> {
    const supabase = await createClient();
    let query = supabase
      .from("comments")
      .select(COMMENT_SELECT)
      .order("created_at", { ascending: false });

    if (postId) query = query.eq("post_id", postId);

    const { data, error } = await query;
    if (error) throw new AppError(error.message, 500);

    return ((data || []) as unknown as SupabaseCommentRow[]).map(mapCommentRow);
  },

  async getCommentById(id: string): Promise<CommentItem> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("comments")
      .select(COMMENT_SELECT)
      .eq("id", id)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500);
    if (!data) throw new AppError(`Comment '${id}' was not found`, 404);

    return mapCommentRow(data as unknown as SupabaseCommentRow);
  },

  async createComment(input: {
    postId: string;
    text: string;
  }): Promise<CommentItem> {
    const authorId = await requireAuthenticatedUserId();
    const postId = input.postId?.trim();
    const text = input.text?.trim();

    if (!postId) throw new AppError("postId is required", 400);
    if (!text) throw new AppError("Comment text is required", 400);

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("comments")
      .insert({
        post_id: postId,
        author_id: authorId,
        content: text,
      })
      .select(COMMENT_SELECT)
      .maybeSingle();

    if (error) throw new AppError(error.message, 400);
    if (!data) {
      throw new AppError(
        "Comment could not be created or read back (RLS or missing post)",
        403
      );
    }

    return mapCommentRow(data as unknown as SupabaseCommentRow);
  },

  async updateComment(id: string, input: { text: string }): Promise<CommentItem> {
    const userId = await requireAuthenticatedUserId();
    const text = input.text?.trim();
    if (!text) throw new AppError("Comment text cannot be empty", 400);

    const supabase = await createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("comments")
      .select("id, author_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) throw new AppError(fetchError.message, 500);
    if (!existing) throw new AppError(`Comment '${id}' was not found`, 404);
    if (existing.author_id !== userId) {
      throw new AppError(
        "You are not allowed to edit another user's comment",
        403
      );
    }

    const { data, error } = await supabase
      .from("comments")
      .update({ content: text })
      .eq("id", id)
      .eq("author_id", userId)
      .select(COMMENT_SELECT)
      .maybeSingle();

    if (error) throw new AppError(error.message, 400);
    if (!data) {
      throw new AppError(
        "Comment could not be updated or read back (RLS or missing record)",
        403
      );
    }

    return mapCommentRow(data as unknown as SupabaseCommentRow);
  },

  async deleteComment(id: string): Promise<void> {
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { data: existing, error: fetchError } = await supabase
      .from("comments")
      .select("id, author_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) throw new AppError(fetchError.message, 500);
    if (!existing) throw new AppError(`Comment '${id}' was not found`, 404);
    if (existing.author_id !== userId) {
      throw new AppError(
        "You are not allowed to delete another user's comment",
        403
      );
    }

    const { error } = await supabase
      .from("comments")
      .delete()
      .eq("id", id)
      .eq("author_id", userId);

    if (error) throw new AppError(error.message, 400);
  },

  // ---------------- BOOKMARKS ----------------
  async getBookmarks(filter: {
    userId?: string;
    postId?: string;
  }): Promise<BookmarkRecord[]> {
    const supabase = await createClient();
    let query = supabase
      .from("bookmarks")
      .select("id, post_id, user_id, created_at");

    if (filter.userId) query = query.eq("user_id", filter.userId);
    if (filter.postId) query = query.eq("post_id", filter.postId);

    const { data, error } = await query;
    if (error) throw new AppError(error.message, 500);

    return (data || []).map((row) => ({
      id: row.id,
      postId: row.post_id,
      userId: row.user_id,
      createdAt: row.created_at,
    }));
  },

  async saveBookmark(postId: string): Promise<BookmarkRecord> {
    if (!postId) throw new AppError("postId is required", 400);
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { data: existing } = await supabase
      .from("bookmarks")
      .select("id, post_id, user_id, created_at")
      .eq("post_id", postId)
      .eq("user_id", userId)
      .maybeSingle();

    if (existing) {
      return {
        id: existing.id,
        postId: existing.post_id,
        userId: existing.user_id,
        createdAt: existing.created_at,
      };
    }

    const { data, error } = await supabase
      .from("bookmarks")
      .insert({ post_id: postId, user_id: userId })
      .select("id, post_id, user_id, created_at")
      .maybeSingle();

    if (error) throw new AppError(error.message, 400);
    if (!data) {
      throw new AppError(
        "Bookmark could not be saved or read back (RLS or missing post)",
        403
      );
    }

    return {
      id: data.id,
      postId: data.post_id,
      userId: data.user_id,
      createdAt: data.created_at,
    };
  },

  async removeBookmark(postId: string): Promise<void> {
    if (!postId) throw new AppError("postId is required", 400);
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", userId);

    if (error) throw new AppError(error.message, 400);
  },
};
