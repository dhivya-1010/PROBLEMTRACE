import crypto from "crypto";
import { CommentItem, CommentRecord, UserRecord } from "@/types";
import { commentRepository } from "@/lib/repositories/commentRepository";
import { postRepository } from "@/lib/repositories/postRepository";
import { userRepository } from "@/lib/repositories/userRepository";
import { AppError } from "@/lib/utils/apiResponse";
import { formatRelativeTime } from "@/lib/utils/formatTime";

export interface CreateCommentInput {
  postId: string;
  authorId: string;
  text: string;
}

export interface UpdateCommentInput {
  text?: string;
  likes?: number;
}

function toCommentItem(
  record: CommentRecord,
  author?: UserRecord
): CommentItem {
  return {
    id: record.id,
    postId: record.postId,
    authorId: record.authorId,
    author: author?.name || "Unknown Researcher",
    handle: author?.handle || "@unknown",
    avatar:
      author?.avatar ||
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    role: author?.role || "Researcher",
    text: record.text,
    timestamp: formatRelativeTime(record.createdAt),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    likes: record.likes ?? 0,
  };
}

export const commentService = {
  async listComments(postId?: string): Promise<CommentItem[]> {
    const [comments, users] = await Promise.all([
      postId
        ? commentRepository.findByPostId(postId)
        : commentRepository.findAll(),
      userRepository.findAll(),
    ]);

    const usersById = new Map<string, UserRecord>();
    for (const u of users) usersById.set(u.id, u);

    return [...comments]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .map((c) => toCommentItem(c, usersById.get(c.authorId)));
  },

  async getCommentById(id: string): Promise<CommentItem> {
    const comment = await commentRepository.findById(id);
    if (!comment) {
      throw new AppError("Comment not found", 404);
    }
    const author = await userRepository.findById(comment.authorId);
    return toCommentItem(comment, author);
  },

  async createComment(input: CreateCommentInput): Promise<CommentItem> {
    const postId = input.postId?.trim();
    const authorId = input.authorId?.trim();
    const text = input.text?.trim();

    if (!postId) throw new AppError("postId is required", 400);
    if (!authorId) throw new AppError("authorId is required", 400);
    if (!text) throw new AppError("Comment text is required", 400);

    const [post, author] = await Promise.all([
      postRepository.findById(postId),
      userRepository.findById(authorId),
    ]);

    if (!post) throw new AppError("Post not found", 404);
    if (!author) throw new AppError("Author user not found", 404);

    const now = new Date().toISOString();
    const record: CommentRecord = {
      id: crypto.randomUUID(),
      postId: post.id,
      authorId: author.id,
      text,
      likes: 0,
      createdAt: now,
      updatedAt: now,
    };

    const created = await commentRepository.create(record);
    return toCommentItem(created, author);
  },

  async updateComment(id: string, input: UpdateCommentInput): Promise<CommentItem> {
    if (input.text !== undefined && !input.text.trim()) {
      throw new AppError("Comment text cannot be empty", 400);
    }

    const updated = await commentRepository.update(id, (current) => ({
      ...current,
      text: input.text !== undefined ? input.text.trim() : current.text,
      likes: input.likes !== undefined ? Math.max(0, input.likes) : current.likes,
      updatedAt: new Date().toISOString(),
    }));

    if (!updated) {
      throw new AppError("Comment not found", 404);
    }

    const author = await userRepository.findById(updated.authorId);
    return toCommentItem(updated, author);
  },

  async deleteComment(id: string): Promise<void> {
    const deleted = await commentRepository.delete(id);
    if (!deleted) {
      throw new AppError("Comment not found", 404);
    }
  },
};
