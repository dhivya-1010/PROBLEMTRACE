import crypto from "crypto";
import { FollowRecord, UserProfile } from "@/types";
import { followRepository } from "@/lib/repositories/followRepository";
import { userRepository } from "@/lib/repositories/userRepository";
import { AppError } from "@/lib/utils/apiResponse";

export const followService = {
  async followUser(
    followerId: string,
    followingId: string
  ): Promise<{
    follow: FollowRecord;
    followersCount: number;
    followingCount: number;
  }> {
    const cleanFollowerId = followerId?.trim();
    const cleanFollowingId = followingId?.trim();

    if (!cleanFollowerId) throw new AppError("followerId is required", 400);
    if (!cleanFollowingId) throw new AppError("followingId is required", 400);
    if (cleanFollowerId === cleanFollowingId) {
      throw new AppError("Users cannot follow themselves", 400);
    }

    const [follower, following] = await Promise.all([
      userRepository.findById(cleanFollowerId),
      userRepository.findById(cleanFollowingId),
    ]);

    if (!follower) throw new AppError("Follower user not found", 404);
    if (!following) throw new AppError("Target user not found", 404);

    const result = await followRepository.createIfNotExists({
      id: crypto.randomUUID(),
      followerId: cleanFollowerId,
      followingId: cleanFollowingId,
      createdAt: new Date().toISOString(),
    });

    if (!result.created) {
      throw new AppError("Already following this user", 409);
    }

    const [targetFollowers, actorFollowing] = await Promise.all([
      followRepository.findByFollowingId(cleanFollowingId),
      followRepository.findByFollowerId(cleanFollowerId),
    ]);

    return {
      follow: result.record,
      followersCount: targetFollowers.length,
      followingCount: actorFollowing.length,
    };
  },

  async unfollowUser(
    followerId: string,
    followingId: string
  ): Promise<{ followersCount: number; followingCount: number }> {
    const cleanFollowerId = followerId?.trim();
    const cleanFollowingId = followingId?.trim();

    if (!cleanFollowerId) throw new AppError("followerId is required", 400);
    if (!cleanFollowingId) throw new AppError("followingId is required", 400);

    const removed = await followRepository.deletePair(
      cleanFollowerId,
      cleanFollowingId
    );
    if (!removed) {
      throw new AppError("Follow relationship not found", 404);
    }

    const [targetFollowers, actorFollowing] = await Promise.all([
      followRepository.findByFollowingId(cleanFollowingId),
      followRepository.findByFollowerId(cleanFollowerId),
    ]);

    return {
      followersCount: targetFollowers.length,
      followingCount: actorFollowing.length,
    };
  },

  async getFollowers(
    userId: string,
    viewerUserId?: string
  ): Promise<UserProfile[]> {
    const target = await userRepository.findById(userId);
    if (!target) throw new AppError("User not found", 404);

    const [allFollows, allUsers] = await Promise.all([
      followRepository.findAll(),
      userRepository.findAll(),
    ]);

    const usersById = new Map(allUsers.map((u) => [u.id, u]));
    const viewerFollowingIds = new Set(
      viewerUserId
        ? allFollows
            .filter((f) => f.followerId === viewerUserId)
            .map((f) => f.followingId)
        : []
    );

    return allFollows
      .filter((f) => f.followingId === userId)
      .map((f) => usersById.get(f.followerId))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map((u) => ({
        ...u,
        followersCount: allFollows.filter((f) => f.followingId === u.id).length,
        followingCount: allFollows.filter((f) => f.followerId === u.id).length,
        isFollowing: viewerUserId ? viewerFollowingIds.has(u.id) : false,
      }));
  },

  async getFollowing(
    userId: string,
    viewerUserId?: string
  ): Promise<UserProfile[]> {
    const target = await userRepository.findById(userId);
    if (!target) throw new AppError("User not found", 404);

    const [allFollows, allUsers] = await Promise.all([
      followRepository.findAll(),
      userRepository.findAll(),
    ]);

    const usersById = new Map(allUsers.map((u) => [u.id, u]));
    const viewerFollowingIds = new Set(
      viewerUserId
        ? allFollows
            .filter((f) => f.followerId === viewerUserId)
            .map((f) => f.followingId)
        : []
    );

    return allFollows
      .filter((f) => f.followerId === userId)
      .map((f) => usersById.get(f.followingId))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map((u) => ({
        ...u,
        followersCount: allFollows.filter((f) => f.followingId === u.id).length,
        followingCount: allFollows.filter((f) => f.followerId === u.id).length,
        isFollowing: viewerUserId ? viewerFollowingIds.has(u.id) : false,
      }));
  },
};
