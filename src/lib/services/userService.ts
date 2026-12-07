import crypto from "crypto";
import { FollowRecord, UserRecord } from "@/types";
import { followRepository } from "@/lib/repositories/followRepository";
import { userRepository } from "@/lib/repositories/userRepository";
import { postRepository } from "@/lib/repositories/postRepository";
import { AppError } from "@/lib/utils/apiResponse";

export interface CreateUserInput {
  name?: string;
  displayName?: string;
  handle?: string;
  username?: string;
  avatar?: string | null;
  role?: string;
  institution?: string;
  bio?: string;
  location?: string;
  github?: string;
  linkedin?: string;
  skills?: string[];
  interests?: string[];
  verified?: boolean;
}

export type UpdateUserInput = Partial<CreateUserInput>;

function normalizeUsername(value: string): string {
  return value.trim().replace(/^@+/, "").replace(/\s+/g, "_").toLowerCase();
}

function toApiUser(user: UserRecord, follows: FollowRecord[], viewerId?: string): UserRecord {
  const username = normalizeUsername(user.username || user.handle);
  return {
    ...user,
    username,
    displayName: user.displayName || user.name,
    interests: user.interests || [],
    followersCount: follows.filter((follow) => follow.followingId === user.id).length,
    followingCount: follows.filter((follow) => follow.followerId === user.id).length,
    isFollowing: viewerId
      ? follows.some(
          (follow) => follow.followerId === viewerId && follow.followingId === user.id
        )
      : false,
  };
}

function cleanStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new AppError(`${field} must be an array of strings`, 400);
  }
  return [...new Set(value.map((item) => item.trim()).filter(Boolean))];
}

function validateUsername(username: string): void {
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    throw new AppError("Username must be 3-30 characters using letters, numbers, dots, underscores, or hyphens", 400);
  }
}

export const userService = {
  async listUsers(viewerId?: string): Promise<UserRecord[]> {
    const [users, follows] = await Promise.all([
      userRepository.findAll(),
      followRepository.findAll(),
    ]);
    if (viewerId && !users.some((user) => user.id === viewerId)) {
      throw new AppError("Viewer user not found", 404);
    }
    return users.map((user) => toApiUser(user, follows, viewerId));
  },

  async getUser(idOrCode: string, viewerId?: string): Promise<UserRecord> {
    const byId = await userRepository.findById(idOrCode);
    const user =
      byId ||
      (await userRepository.findByCode(idOrCode)) ||
      (await userRepository.findByHandle(idOrCode));
    if (!user) throw new AppError("User not found", 404);

    const [follows, viewer] = await Promise.all([
      followRepository.findAll(),
      viewerId ? userRepository.findById(viewerId) : Promise.resolve(undefined),
    ]);
    if (viewerId && !viewer) throw new AppError("Viewer user not found", 404);
    return toApiUser(user, follows, viewerId);
  },

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const displayName = (input.displayName || input.name || "").trim();
    const rawUsername = (input.username || input.handle || "").trim();
    if (!displayName) throw new AppError("Display name is required", 400);
    if (!rawUsername) throw new AppError("Username is required", 400);
    const username = normalizeUsername(rawUsername);
    validateUsername(username);
    if (input.skills !== undefined && !Array.isArray(input.skills)) {
      throw new AppError("skills must be an array of strings", 400);
    }
    if (input.interests !== undefined && !Array.isArray(input.interests)) {
      throw new AppError("interests must be an array of strings", 400);
    }

    const now = new Date().toISOString();
    const created = await userRepository.createWithNextCode((userCode, existingUsers) => {
      if (existingUsers.some((user) => normalizeUsername(user.username || user.handle) === username)) {
        throw new AppError(`Username @${username} is already taken`, 409);
      }
      return {
        id: crypto.randomUUID(),
        userCode,
        name: displayName,
        displayName,
        handle: `@${username}`,
        username,
        avatar: input.avatar?.trim() || "",
        role: input.role?.trim() || "Research Contributor",
        institution: input.institution?.trim() || "Independent Commons",
        bio: input.bio?.trim() || "",
        location: input.location?.trim() || "",
        github: input.github?.trim() || "",
        linkedin: input.linkedin?.trim() || "",
        skills: input.skills ? cleanStringArray(input.skills, "skills") : [],
        interests: input.interests ? cleanStringArray(input.interests, "interests") : [],
        verified: Boolean(input.verified ?? false),
        followersCount: 0,
        followingCount: 0,
        problemsCount: 0,
        projectsCount: 0,
        solutionsCount: 0,
        createdAt: now,
        updatedAt: now,
      };
    });
    return toApiUser(created, [], undefined);
  },

  async updateUser(id: string, input: UpdateUserInput): Promise<UserRecord> {
    const existing = await userRepository.findById(id);
    if (!existing) throw new AppError("User not found", 404);

    const nextName = input.displayName ?? input.name;
    if (nextName !== undefined && !nextName.trim()) {
      throw new AppError("Display name cannot be empty", 400);
    }

    const nextUsername = input.username ?? input.handle;
    let normalizedUsername = normalizeUsername(existing.username || existing.handle);
    if (nextUsername !== undefined) {
      normalizedUsername = normalizeUsername(nextUsername);
      validateUsername(normalizedUsername);
      const collision = await userRepository.findByHandle(normalizedUsername);
      if (collision && collision.id !== id) {
        throw new AppError(`Username @${normalizedUsername} is already taken`, 409);
      }
    }
    if (input.skills !== undefined) cleanStringArray(input.skills, "skills");
    if (input.interests !== undefined) cleanStringArray(input.interests, "interests");

    const updated = await userRepository.update(id, (current) => {
      const displayName = nextName?.trim();
      return {
        ...current,
        name: displayName ?? current.name,
        displayName: displayName ?? current.displayName ?? current.name,
        handle: `@${normalizedUsername}`,
        username: normalizedUsername,
        avatar:
          input.avatar !== undefined
            ? typeof input.avatar === "string" ? input.avatar.trim() : ""
            : current.avatar,
        role: input.role !== undefined ? input.role.trim() : current.role,
        institution:
          input.institution !== undefined ? input.institution.trim() : current.institution,
        bio: input.bio !== undefined ? input.bio.trim() : current.bio,
        location: input.location !== undefined ? input.location.trim() : current.location,
        github: input.github !== undefined ? input.github.trim() : current.github,
        linkedin: input.linkedin !== undefined ? input.linkedin.trim() : current.linkedin,
        skills: input.skills !== undefined ? cleanStringArray(input.skills, "skills") : current.skills,
        interests:
          input.interests !== undefined
            ? cleanStringArray(input.interests, "interests")
            : current.interests || [],
        verified: input.verified !== undefined ? Boolean(input.verified) : current.verified,
        updatedAt: new Date().toISOString(),
      };
    });
    if (!updated) throw new AppError("User not found", 404);
    return this.getUser(updated.id);
  },

  async searchUsers(query: string, viewerId?: string): Promise<UserRecord[]> {
    const search = query.trim().toLowerCase();
    if (!search) throw new AppError("Search query cannot be empty", 400);
    const users = await this.listUsers(viewerId);
    return users.filter((user) =>
      [
        user.username || user.handle,
        user.displayName || user.name,
        user.bio,
        ...user.skills,
        ...(user.interests || []),
      ].some((value) => value.toLowerCase().includes(search))
    );
  },

  async suggestUsers(viewerId: string): Promise<UserRecord[]> {
    if (!viewerId) throw new AppError("viewerId is required", 400);
    const [viewer, users, follows] = await Promise.all([
      userRepository.findById(viewerId),
      userRepository.findAll(),
      followRepository.findAll(),
    ]);
    if (!viewer) throw new AppError("Viewer user not found", 404);

    const followedIds = new Set(
      follows.filter((follow) => follow.followerId === viewerId).map((follow) => follow.followingId)
    );
    const interests = new Set(
      [...(viewer.skills || []), ...(viewer.interests || [])].map((item) => item.toLowerCase())
    );
    return users
      .filter((user) => user.id !== viewerId && !followedIds.has(user.id))
      .map((user) => ({
        user,
        score: [...(user.skills || []), ...(user.interests || [])].reduce(
          (score, item) => score + (interests.has(item.toLowerCase()) ? 1 : 0),
          0
        ),
      }))
      .sort((a, b) => b.score - a.score || a.user.name.localeCompare(b.user.name))
      .slice(0, 8)
      .map(({ user }) => toApiUser(user, follows, viewerId));
  },

  async deleteUser(id: string): Promise<void> {
    const user = await userRepository.findById(id);
    if (!user) throw new AppError("User not found", 404);
    const authoredPosts = (await postRepository.findAll()).some((post) => post.authorId === id);
    if (authoredPosts) {
      throw new AppError("Cannot delete a user who owns posts", 409);
    }
    await followRepository.deleteForUser(id);
    const deleted = await userRepository.delete(id);
    if (!deleted) throw new AppError("User not found", 404);
  },
};
