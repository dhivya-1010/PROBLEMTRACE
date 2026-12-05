import crypto from "crypto";
import { LikeRecord } from "@/types";
import { likeRepository } from "@/lib/repositories/likeRepository";
import { postRepository } from "@/lib/repositories/postRepository";
import { userRepository } from "@/lib/repositories/userRepository";
import { AppError } from "@/lib/utils/apiResponse";

export const likeService = {
  async getLikes(filter: { postId?: string; userId?: string } = {}) {
    const all = await likeRepository.findAll();
    const filtered = all.filter((l) => {
      if (filter.postId && l.postId !== filter.postId) return false;
      if (filter.userId && l.userId !== filter.userId) return false;
      return true;
    });

    return {
      likes: filtered,
      count: filtered.length,
    };
  },

  async likePost(postId: string, userId: string): Promise<{ like: LikeRecord; likesCount: number }> {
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

    const result = await likeRepository.createIfNotExists({
      id: crypto.randomUUID(),
      postId: cleanPostId,
      userId: cleanUserId,
      createdAt: new Date().toISOString(),
    });

    if (!result.created) {
      throw new AppError("User has already liked this post", 409);
    }

    const postLikes = await likeRepository.findByPostId(cleanPostId);
    return {
      like: result.record,
      likesCount: postLikes.length,
    };
  },

  async unlikePost(postId: string, userId: string): Promise<{ likesCount: number }> {
    const cleanPostId = postId?.trim();
    const cleanUserId = userId?.trim();

    if (!cleanPostId) throw new AppError("postId is required", 400);
    if (!cleanUserId) throw new AppError("userId is required", 400);

    const removed = await likeRepository.deleteByPostAndUser(
      cleanPostId,
      cleanUserId
    );
    if (!removed) {
      throw new AppError("Like record not found", 404);
    }

    const postLikes = await likeRepository.findByPostId(cleanPostId);
    return {
      likesCount: postLikes.length,
    };
  },
};
