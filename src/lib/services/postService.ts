import crypto from "crypto";
import {
  BookmarkRecord,
  CommentItem,
  CommentRecord,
  LikeRecord,
  PostCdevMatch,
  PostConstraint,
  PostItem,
  PostRecord,
  UserRecord,
} from "@/types";
import { postRepository } from "@/lib/repositories/postRepository";
import { userRepository } from "@/lib/repositories/userRepository";
import { commentRepository } from "@/lib/repositories/commentRepository";
import { likeRepository } from "@/lib/repositories/likeRepository";
import { bookmarkRepository } from "@/lib/repositories/bookmarkRepository";
import { AppError } from "@/lib/utils/apiResponse";
import { formatRelativeTime } from "@/lib/utils/formatTime";

const VALID_STATUSES = new Set(["Open", "Exploring", "In Validation", "Solved"]);

export interface ListPostsFilter {
  viewerUserId?: string;
  authorId?: string;
  category?: string;
  status?: string;
  search?: string;
  savedOnly?: boolean;
}

export interface CreatePostInput {
  authorId: string;
  title: string;
  description: string;
  category?: string;
  status?: "Open" | "Exploring" | "In Validation" | "Solved";
  image?: string;
  imageCaption?: string;
  skills?: string[];
  constraints?: PostConstraint[];
  cdevMatch?: PostCdevMatch;
  location?: string;
}

export interface UpdatePostInput {
  title?: string;
  description?: string;
  category?: string;
  status?: "Open" | "Exploring" | "In Validation" | "Solved";
  image?: string;
  imageCaption?: string;
  skills?: string[];
  constraints?: PostConstraint[];
  cdevMatch?: PostCdevMatch;
  location?: string;
}

function hydrateComment(
  comment: CommentRecord,
  usersById: Map<string, UserRecord>
): CommentItem {
  const author = usersById.get(comment.authorId);
  return {
    id: comment.id,
    postId: comment.postId,
    authorId: comment.authorId,
    author: author?.name || "Unknown Researcher",
    handle: author?.handle || "@unknown",
    avatar:
      author?.avatar ||
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    role: author?.role || "Researcher",
    text: comment.text,
    timestamp: formatRelativeTime(comment.createdAt),
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    likes: comment.likes ?? 0,
  };
}

export function hydratePost(
  post: PostRecord,
  usersById: Map<string, UserRecord>,
  postComments: CommentRecord[],
  postLikes: LikeRecord[],
  postBookmarks: BookmarkRecord[],
  viewerUserId?: string
): PostItem {
  const author = usersById.get(post.authorId);
  const sortedComments = [...postComments].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const hydratedComments = sortedComments.map((c) =>
    hydrateComment(c, usersById)
  );

  return {
    id: post.id,
    problemCode: post.problemCode,
    authorId: post.authorId,
    author: {
      id: author?.id || post.authorId,
      userCode: author?.userCode,
      name: author?.name || "Unknown Researcher",
      handle: author?.handle || "@unknown",
      role: author?.role || "Research Contributor",
      institution: author?.institution || "Global Commons",
      avatar:
        author?.avatar ||
        "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
      verified: author?.verified ?? false,
    },
    timestamp: formatRelativeTime(post.createdAt),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    category: post.category,
    status: post.status,
    title: post.title,
    description: post.description,
    image: post.image,
    imageCaption: post.imageCaption,
    skills: post.skills || [],
    tags: post.tags,
    constraints: post.constraints || [],
    availableResources: post.availableResources,
    environmentalConditions: post.environmentalConditions,
    cdevMatch: post.cdevMatch,
    likesCount: postLikes.length,
    isLiked: viewerUserId
      ? postLikes.some((l) => l.userId === viewerUserId)
      : false,
    isSaved: viewerUserId
      ? postBookmarks.some((b) => b.userId === viewerUserId)
      : false,
    commentsCount: hydratedComments.length,
    comments: hydratedComments,
    location: post.location,
  };
}

async function loadHydrationContext() {
  const [posts, users, comments, likes, bookmarks] = await Promise.all([
    postRepository.findAll(),
    userRepository.findAll(),
    commentRepository.findAll(),
    likeRepository.findAll(),
    bookmarkRepository.findAll(),
  ]);

  const usersById = new Map<string, UserRecord>();
  for (const u of users) usersById.set(u.id, u);

  const commentsByPostId = new Map<string, CommentRecord[]>();
  for (const c of comments) {
    const arr = commentsByPostId.get(c.postId) || [];
    arr.push(c);
    commentsByPostId.set(c.postId, arr);
  }

  const likesByPostId = new Map<string, LikeRecord[]>();
  for (const l of likes) {
    const arr = likesByPostId.get(l.postId) || [];
    arr.push(l);
    likesByPostId.set(l.postId, arr);
  }

  const bookmarksByPostId = new Map<string, BookmarkRecord[]>();
  for (const b of bookmarks) {
    const arr = bookmarksByPostId.get(b.postId) || [];
    arr.push(b);
    bookmarksByPostId.set(b.postId, arr);
  }

  return {
    posts,
    usersById,
    commentsByPostId,
    likesByPostId,
    bookmarksByPostId,
  };
}

export const postService = {
  async listPosts(filter: ListPostsFilter = {}): Promise<PostItem[]> {
    const {
      posts,
      usersById,
      commentsByPostId,
      likesByPostId,
      bookmarksByPostId,
    } = await loadHydrationContext();

    const sorted = [...posts].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const hydrated = sorted.map((post) =>
      hydratePost(
        post,
        usersById,
        commentsByPostId.get(post.id) || [],
        likesByPostId.get(post.id) || [],
        bookmarksByPostId.get(post.id) || [],
        filter.viewerUserId
      )
    );

    return hydrated.filter((p) => {
      if (filter.authorId && p.authorId !== filter.authorId) return false;
      if (
        filter.category &&
        filter.category !== "All" &&
        !p.category.toLowerCase().includes(filter.category.toLowerCase())
      ) {
        return false;
      }
      if (
        filter.status &&
        filter.status !== "All" &&
        p.status !== filter.status
      ) {
        return false;
      }
      if (filter.savedOnly && !p.isSaved) return false;
      if (filter.search) {
        const q = filter.search.toLowerCase();
        const matches =
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.skills.some((s) => s.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  },

  async getPostById(id: string, viewerUserId?: string): Promise<PostItem> {
    const post = await postRepository.findById(id);
    if (!post) {
      throw new AppError("Post not found", 404);
    }

    const [users, comments, likes, bookmarks] = await Promise.all([
      userRepository.findAll(),
      commentRepository.findByPostId(id),
      likeRepository.findByPostId(id),
      bookmarkRepository.findAll(),
    ]);

    const usersById = new Map<string, UserRecord>();
    for (const u of users) usersById.set(u.id, u);

    const postBookmarks = bookmarks.filter((b) => b.postId === id);

    return hydratePost(
      post,
      usersById,
      comments,
      likes,
      postBookmarks,
      viewerUserId
    );
  },

  async createPost(input: CreatePostInput): Promise<PostItem> {
    const title = input.title?.trim();
    const description = input.description?.trim();
    const authorId = input.authorId?.trim();

    if (!authorId) {
      throw new AppError("authorId is required", 400);
    }
    if (!title) {
      throw new AppError("Post title is required", 400);
    }
    if (!description) {
      throw new AppError("Post description is required", 400);
    }

    const author = await userRepository.findById(authorId);
    if (!author) {
      throw new AppError("Author user not found", 404);
    }

    const status = input.status || "Open";
    if (!VALID_STATUSES.has(status)) {
      throw new AppError("Invalid post status", 400);
    }

    const allPosts = await postRepository.findAll();
    const maxPt = allPosts.reduce((max, p) => {
      const m = /^PT-(\d+)$/i.exec(p.problemCode || "");
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0);
    const problemCode = `PT-${String(maxPt + 1).padStart(6, "0")}`;

    const now = new Date().toISOString();
    const record: PostRecord = {
      id: crypto.randomUUID(),
      problemCode,
      authorId: author.id,
      category: input.category?.trim() || "Energy Storage · Healthcare",
      status,
      title,
      description,
      image:
        input.image?.trim() ||
        "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=1000&auto=format&fit=crop&q=80",
      imageCaption:
        input.imageCaption?.trim() ||
        "Technical schematic submitted with verification parameters.",
      skills:
        Array.isArray(input.skills) && input.skills.length > 0
          ? input.skills.map((s) => s.trim()).filter(Boolean)
          : ["#OpenResearch"],
      constraints:
        Array.isArray(input.constraints) && input.constraints.length > 0
          ? input.constraints
          : [{ label: "Target Scope", value: "Open Spec" }],
      cdevMatch: input.cdevMatch || {
        score: Math.floor(Math.random() * 18) + 78,
        reference: "Historical CDEV Library Candidate",
        targetId: "cdev",
      },
      location: input.location?.trim() || author.location || "Global Commons",
      createdAt: now,
      updatedAt: now,
    };

    const created = await postRepository.create(record);

    await userRepository.update(author.id, (u) => ({
      ...u,
      problemsCount: (u.problemsCount || 0) + 1,
      updatedAt: now,
    }));

    return this.getPostById(created.id, author.id);
  },

  async updatePost(
    id: string,
    input: UpdatePostInput,
    viewerUserId?: string
  ): Promise<PostItem> {
    const existing = await postRepository.findById(id);
    if (!existing) throw new AppError("Post not found", 404);
    if (!viewerUserId) throw new AppError("viewerUserId is required to edit a post", 400);
    if (!(await userRepository.findById(viewerUserId))) {
      throw new AppError("Viewer user not found", 404);
    }
    if (existing.authorId !== viewerUserId) {
      throw new AppError("Only the post author can edit this post", 403);
    }
    if (input.title !== undefined && !input.title.trim()) {
      throw new AppError("Post title cannot be empty", 400);
    }
    if (input.description !== undefined && !input.description.trim()) {
      throw new AppError("Post description cannot be empty", 400);
    }
    if (input.status !== undefined && !VALID_STATUSES.has(input.status)) {
      throw new AppError("Invalid post status", 400);
    }

    const updated = await postRepository.update(id, (current) => ({
      ...current,
      title: input.title !== undefined ? input.title.trim() : current.title,
      description:
        input.description !== undefined
          ? input.description.trim()
          : current.description,
      category:
        input.category !== undefined ? input.category.trim() : current.category,
      status: input.status !== undefined ? input.status : current.status,
      image: input.image !== undefined ? input.image.trim() : current.image,
      imageCaption:
        input.imageCaption !== undefined
          ? input.imageCaption.trim()
          : current.imageCaption,
      skills:
        input.skills !== undefined
          ? input.skills.map((s) => s.trim()).filter(Boolean)
          : current.skills,
      constraints:
        input.constraints !== undefined
          ? input.constraints
          : current.constraints,
      cdevMatch:
        input.cdevMatch !== undefined ? input.cdevMatch : current.cdevMatch,
      location:
        input.location !== undefined ? input.location.trim() : current.location,
      updatedAt: new Date().toISOString(),
    }));

    if (!updated) {
      throw new AppError("Post not found", 404);
    }

    return this.getPostById(updated.id, viewerUserId);
  },

  async deletePost(id: string, viewerUserId?: string): Promise<void> {
    const existing = await postRepository.findById(id);
    if (!existing) throw new AppError("Post not found", 404);
    if (!viewerUserId) throw new AppError("viewerUserId is required to delete a post", 400);
    if (!(await userRepository.findById(viewerUserId))) {
      throw new AppError("Viewer user not found", 404);
    }
    if (existing.authorId !== viewerUserId) {
      throw new AppError("Only the post author can delete this post", 403);
    }
    const deleted = await postRepository.delete(id);
    if (!deleted) {
      throw new AppError("Post not found", 404);
    }

    await Promise.all([
      commentRepository.deleteByPostId(id),
      likeRepository.deleteByPostId(id),
      bookmarkRepository.deleteByPostId(id),
      userRepository.update(deleted.authorId, (u) => ({
        ...u,
        problemsCount: Math.max(0, (u.problemsCount || 0) - 1),
        updatedAt: new Date().toISOString(),
      })),
    ]);
  },
};
