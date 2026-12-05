import crypto from "crypto";
import { BookmarkRecord, PostItem } from "@/types";
import { bookmarkRepository } from "@/lib/repositories/bookmarkRepository";
import { postRepository } from "@/lib/repositories/postRepository";
import { userRepository } from "@/lib/repositories/userRepository";
import { postService } from "@/lib/services/postService";
import { AppError } from "@/lib/utils/apiResponse";

export const bookmarkService = {
  async getBookmarks(filter: { userId?: string; postId?: string } = {}): Promise<{
    bookmarks: BookmarkRecord[];
    count: number;
    posts: PostItem[];
  }> {
    const all = await bookmarkRepository.findAll();
    const filtered = all.filter((b) => {
      if (filter.userId && b.userId !== filter.userId) return false;
      if (filter.postId && b.postId !== filter.postId) return false;
      return true;
    });

    let posts: PostItem[] = [];
    if (filter.userId) {
      posts = await postService.listPosts({
        viewerUserId: filter.userId,
        savedOnly: true,
      });
    }

    return {
      bookmarks: filtered,
      count: filtered.length,
      posts,
    };
  },

  async saveBookmark(postId: string, userId: string): Promise<BookmarkRecord> {
    const cleanPostId = postId?.trim();
    const cleanUserId = userId?.trim();

    if (!cleanPostId) throw new AppError("postId is required", 400);
    if (!cleanUserId) throw new AppError("userId is required", 400);

    const [post, user] = await Promise.all([
      postRepository.findById(cleanPostId),
      userRepository.findById(cleanUserId),
    ]);

    if (!post) throw new AppError("Post not found", 404);
    if (!user) throw new AppError("User not found", 404);

    const result = await bookmarkRepository.createIfNotExists({
      id: crypto.randomUUID(),
      postId: cleanPostId,
      userId: cleanUserId,
      createdAt: new Date().toISOString(),
    });

    if (!result.created) {
      throw new AppError("Post is already bookmarked by this user", 409);
    }

    return result.record;
  },

  async removeBookmark(postId: string, userId: string): Promise<void> {
    const cleanPostId = postId?.trim();
    const cleanUserId = userId?.trim();

    if (!cleanPostId) throw new AppError("postId is required", 400);
    if (!cleanUserId) throw new AppError("userId is required", 400);

    const removed = await bookmarkRepository.deleteByPostAndUser(
      cleanPostId,
      cleanUserId
    );
    if (!removed) {
      throw new AppError("Bookmark not found", 404);
    }
  },
};
