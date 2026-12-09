import { createClient } from "@/lib/supabase/server";
import { supabaseEngagementService } from "@/lib/supabase/engagementService";
import { AppError } from "@/lib/utils/apiResponse";
import { formatRelativeTime } from "@/lib/utils/formatTime";
import type {
  BookmarkRecord,
  CommentItem,
  LikeRecord,
  PostCdevMatch,
  PostConstraint,
  PostItem,
} from "@/types";

const VALID_STATUSES = new Set(["Open", "Exploring", "In Validation", "Solved"]);
const VALID_VISIBILITIES = new Set(["public", "draft", "private"]);

export interface ListPostsFilter {
  viewerUserId?: string;
  authorId?: string;
  category?: string;
  status?: string;
  search?: string;
  savedOnly?: boolean;
}

export interface CreatePostInput {
  title: string;
  description: string;
  category?: string;
  tags?: string[];
  skills?: string[];
  location?: string;
  status?: "Open" | "Exploring" | "In Validation" | "Solved";
  visibility?: "public" | "draft" | "private";
  image?: string;
  mediaUrls?: string[];
  imageCaption?: string;
  constraints?: PostConstraint[];
  availableResources?: string[];
  environmentalConditions?: string;
  cdevMatch?: PostCdevMatch;
}

export interface UpdatePostInput {
  title?: string;
  description?: string;
  category?: string;
  tags?: string[];
  skills?: string[];
  location?: string;
  status?: "Open" | "Exploring" | "In Validation" | "Solved";
  visibility?: "public" | "draft" | "private";
  image?: string;
  mediaUrls?: string[];
  imageCaption?: string;
  constraints?: PostConstraint[];
  availableResources?: string[];
  environmentalConditions?: string;
  cdevMatch?: PostCdevMatch;
}

interface SupabasePostRow {
  id: string;
  post_code: string;
  author_id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  skills: string[];
  location: string;
  status: "Open" | "Exploring" | "In Validation" | "Solved";
  visibility: "public" | "draft" | "private";
  media_urls: string[];
  image_caption: string | null;
  constraints: PostConstraint[] | null;
  available_resources: string[];
  environmental_conditions: string | null;
  cdev_match: PostCdevMatch | null;
  created_at: string;
  updated_at: string;
  author?: {
    id: string;
    user_code: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
    role: string | null;
    verified: boolean | null;
    institution: string | null;
  } | null;
}

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80";

function mapSupabasePostToItem(
  row: SupabasePostRow,
  postComments: CommentItem[],
  postLikes: LikeRecord[],
  postBookmarks: BookmarkRecord[],
  viewerUserId?: string
): PostItem {

  const authorName =
    row.author?.display_name || row.author?.username || "Unknown Researcher";
  const authorHandle = row.author?.username
    ? `@${row.author.username.replace(/^@/, "")}`
    : "@unknown";
  const mediaUrls = Array.isArray(row.media_urls) ? row.media_urls : [];

  return {
    id: row.id,
    problemCode: row.post_code,
    authorId: row.author_id,
    author: {
      id: row.author?.id || row.author_id,
      userCode: row.author?.user_code,
      name: authorName,
      handle: authorHandle,
      role: row.author?.role || "Research Contributor",
      institution: row.author?.institution || "Global Commons",
      avatar: row.author?.avatar_url || DEFAULT_AVATAR,
      verified: row.author?.verified ?? false,
    },
    location: row.location || "",
    timestamp: formatRelativeTime(row.created_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    category: row.category || "Energy Storage · Healthcare",
    status: row.status,
    title: row.title,
    description: row.description,
    image: mediaUrls[0] || "",
    imageCaption: row.image_caption || undefined,
    skills: Array.isArray(row.skills) ? row.skills : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    constraints: Array.isArray(row.constraints) ? row.constraints : [],
    availableResources: Array.isArray(row.available_resources)
      ? row.available_resources
      : [],
    environmentalConditions: row.environmental_conditions || undefined,
    cdevMatch: row.cdev_match || undefined,
    likesCount: postLikes.length,
    isLiked: viewerUserId
      ? postLikes.some((l) => l.userId === viewerUserId)
      : false,
    isSaved: viewerUserId
      ? postBookmarks.some((b) => b.userId === viewerUserId)
      : false,
    commentsCount: postComments.length,
    comments: postComments,
  };
}

const POST_SELECT = `
  id,
  post_code,
  author_id,
  title,
  description,
  category,
  tags,
  skills,
  location,
  status,
  visibility,
  media_urls,
  image_caption,
  constraints,
  available_resources,
  environmental_conditions,
  cdev_match,
  created_at,
  updated_at,
  author:profiles!posts_author_id_fkey (
    id,
    user_code,
    username,
    display_name,
    avatar_url,
    role,
    verified,
    institution
  )
`;

export const supabasePostService = {
  async getAuthenticatedUserId(): Promise<string | null> {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return data.user.id;
  },

  async requireAuthenticatedUserId(): Promise<string> {
    const userId = await this.getAuthenticatedUserId();
    if (!userId) {
      throw new AppError("Authentication required", 401);
    }
    return userId;
  },

  async listPosts(filter: ListPostsFilter = {}): Promise<PostItem[]> {
    const supabase = await createClient();
    const viewerUserId =
      filter.viewerUserId || (await this.getAuthenticatedUserId()) || undefined;

    let query = supabase
      .from("posts")
      .select(POST_SELECT)
      .order("created_at", { ascending: false });

    if (filter.authorId) {
      query = query.eq("author_id", filter.authorId);
    }
    if (filter.category && filter.category !== "All") {
      query = query.ilike("category", `%${filter.category}%`);
    }
    if (filter.status && filter.status !== "All") {
      query = query.eq("status", filter.status);
    }
    if (filter.search) {
      const q = filter.search.trim();
      if (q) {
        query = query.or(
          `title.ilike.%${q}%,description.ilike.%${q}%,category.ilike.%${q}%,post_code.ilike.%${q}%`
        );
      }
    }

    const { data, error } = await query;
    if (error) {
      throw new AppError(error.message, 500);
    }

    const rows = (data || []) as unknown as SupabasePostRow[];

    const [comments, likes, bookmarks] = await Promise.all([
      supabaseEngagementService.listComments(),
      supabaseEngagementService.getLikes({}),
      viewerUserId
        ? supabaseEngagementService.getBookmarks({ userId: viewerUserId })
        : Promise.resolve([] as BookmarkRecord[]),
    ]);

    let items = rows.map((row) =>
      mapSupabasePostToItem(
        row,
        comments.filter((c) => c.postId === row.id),
        likes.filter((l) => l.postId === row.id),
        bookmarks.filter((b) => b.postId === row.id),
        viewerUserId
      )
    );

    if (filter.savedOnly && viewerUserId) {
      items = items.filter((item) => item.isSaved);
    }

    return items;
  },

  async getPostById(id: string, viewerUserId?: string): Promise<PostItem> {
    const supabase = await createClient();
    const resolvedViewer =
      viewerUserId || (await this.getAuthenticatedUserId()) || undefined;

    const { data, error } = await supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new AppError(error.message, 500);
    }
    if (!data) {
      throw new AppError(`Post '${id}' was not found`, 404);
    }

    const [comments, likes, bookmarks] = await Promise.all([
      supabaseEngagementService.listComments(id),
      supabaseEngagementService.getLikes({ postId: id }),
      resolvedViewer
        ? supabaseEngagementService.getBookmarks({
            postId: id,
            userId: resolvedViewer,
          })
        : Promise.resolve([] as BookmarkRecord[]),
    ]);

    return mapSupabasePostToItem(
      data as unknown as SupabasePostRow,
      comments,
      likes,
      bookmarks,
      resolvedViewer
    );
  },

  async createPost(input: CreatePostInput): Promise<PostItem> {
    const authorId = await this.requireAuthenticatedUserId();

    const title = input.title?.trim();
    const description = input.description?.trim();
    if (!title) {
      throw new AppError("title is required", 400);
    }
    if (!description) {
      throw new AppError("description is required", 400);
    }

    const status = input.status ?? "Open";
    if (!VALID_STATUSES.has(status)) {
      throw new AppError(`Invalid status '${status}'`, 400);
    }

    const visibility = input.visibility ?? "public";
    if (!VALID_VISIBILITIES.has(visibility)) {
      throw new AppError(`Invalid visibility '${visibility}'`, 400);
    }

    const mediaUrls = Array.isArray(input.mediaUrls)
      ? input.mediaUrls.filter(Boolean)
      : input.image
      ? [input.image]
      : [];

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("posts")
      .insert({
        author_id: authorId,
        title,
        description,
        category: input.category?.trim() || "Energy Storage · Healthcare",
        tags: Array.isArray(input.tags) ? input.tags : [],
        skills: Array.isArray(input.skills) ? input.skills : [],
        location: input.location?.trim() || "",
        status,
        visibility,
        media_urls: mediaUrls,
        image_caption: input.imageCaption?.trim() || null,
        constraints: Array.isArray(input.constraints) ? input.constraints : [],
        available_resources: Array.isArray(input.availableResources)
          ? input.availableResources
          : [],
        environmental_conditions: input.environmentalConditions?.trim() || null,
        cdev_match: input.cdevMatch ?? null,
      })
      .select(POST_SELECT)
      .maybeSingle();

    if (error) {
      throw new AppError(error.message, 500);
    }
    if (!data) {
      throw new AppError(
        "Post could not be created or read back (RLS or missing profile)",
        403
      );
    }

    return mapSupabasePostToItem(
      data as unknown as SupabasePostRow,
      [],
      [],
      [],
      authorId
    );
  },

  async updatePost(id: string, patch: UpdatePostInput): Promise<PostItem> {
    const viewerUserId = await this.requireAuthenticatedUserId();
    const supabase = await createClient();

    const { data: existing, error: fetchError } = await supabase
      .from("posts")
      .select("id, author_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      throw new AppError(fetchError.message, 500);
    }
    if (!existing) {
      throw new AppError(`Post '${id}' was not found`, 404);
    }
    if (existing.author_id !== viewerUserId) {
      throw new AppError(
        "You are not allowed to edit another user's post",
        403
      );
    }

    const updates: Record<string, unknown> = {};
    if (patch.title !== undefined) {
      const trimmed = patch.title.trim();
      if (!trimmed) {
        throw new AppError("title cannot be empty", 400);
      }
      updates.title = trimmed;
    }
    if (patch.description !== undefined) {
      const trimmed = patch.description.trim();
      if (!trimmed) {
        throw new AppError("description cannot be empty", 400);
      }
      updates.description = trimmed;
    }
    if (patch.category !== undefined) updates.category = patch.category.trim();
    if (patch.tags !== undefined) updates.tags = patch.tags;
    if (patch.skills !== undefined) updates.skills = patch.skills;
    if (patch.location !== undefined) updates.location = patch.location.trim();
    if (patch.status !== undefined) {
      if (!VALID_STATUSES.has(patch.status)) {
        throw new AppError(`Invalid status '${patch.status}'`, 400);
      }
      updates.status = patch.status;
    }
    if (patch.visibility !== undefined) {
      if (!VALID_VISIBILITIES.has(patch.visibility)) {
        throw new AppError(`Invalid visibility '${patch.visibility}'`, 400);
      }
      updates.visibility = patch.visibility;
    }
    if (patch.mediaUrls !== undefined) {
      updates.media_urls = patch.mediaUrls;
    } else if (patch.image !== undefined) {
      updates.media_urls = patch.image ? [patch.image] : [];
    }
    if (patch.imageCaption !== undefined) {
      updates.image_caption = patch.imageCaption.trim() || null;
    }
    if (patch.constraints !== undefined) updates.constraints = patch.constraints;
    if (patch.availableResources !== undefined) {
      updates.available_resources = patch.availableResources;
    }
    if (patch.environmentalConditions !== undefined) {
      updates.environmental_conditions =
        patch.environmentalConditions.trim() || null;
    }
    if (patch.cdevMatch !== undefined) updates.cdev_match = patch.cdevMatch;

    const { data, error } = await supabase
      .from("posts")
      .update(updates)
      .eq("id", id)
      .eq("author_id", viewerUserId)
      .select(POST_SELECT)
      .maybeSingle();

    if (error) {
      throw new AppError(error.message, 500);
    }
    if (!data) {
      throw new AppError(
        "Post could not be updated or read back (RLS or missing record)",
        403
      );
    }

    const [comments, likes, bookmarks] = await Promise.all([
      supabaseEngagementService.listComments(id),
      supabaseEngagementService.getLikes({ postId: id }),
      supabaseEngagementService.getBookmarks({
        postId: id,
        userId: viewerUserId,
      }),
    ]);

    return mapSupabasePostToItem(
      data as unknown as SupabasePostRow,
      comments,
      likes,
      bookmarks,
      viewerUserId
    );
  },

  async deletePost(id: string): Promise<void> {
    const viewerUserId = await this.requireAuthenticatedUserId();
    const supabase = await createClient();

    const { data: existing, error: fetchError } = await supabase
      .from("posts")
      .select("id, author_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      throw new AppError(fetchError.message, 500);
    }
    if (!existing) {
      throw new AppError(`Post '${id}' was not found`, 404);
    }
    if (existing.author_id !== viewerUserId) {
      throw new AppError(
        "You are not allowed to delete another user's post",
        403
      );
    }

    const { error } = await supabase
      .from("posts")
      .delete()
      .eq("id", id)
      .eq("author_id", viewerUserId);

    if (error) {
      throw new AppError(error.message, 500);
    }
  },
};
