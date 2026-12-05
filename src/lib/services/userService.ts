import crypto from "crypto";
import { UserRecord } from "@/types";
import { userRepository } from "@/lib/repositories/userRepository";
import { AppError } from "@/lib/utils/apiResponse";

export interface CreateUserInput {
  name: string;
  handle: string;
  avatar?: string;
  role?: string;
  institution?: string;
  bio?: string;
  location?: string;
  github?: string;
  linkedin?: string;
  skills?: string[];
  verified?: boolean;
}

export interface UpdateUserInput {
  name?: string;
  handle?: string;
  avatar?: string;
  role?: string;
  institution?: string;
  bio?: string;
  location?: string;
  github?: string;
  linkedin?: string;
  skills?: string[];
  verified?: boolean;
}

function normalizeHandle(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, "_");
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
}

export const userService = {
  async listUsers(): Promise<UserRecord[]> {
    return userRepository.findAll();
  },

  async getUser(idOrCode: string): Promise<UserRecord> {
    const byId = await userRepository.findById(idOrCode);
    if (byId) return byId;

    const byCode = await userRepository.findByCode(idOrCode);
    if (byCode) return byCode;

    const byHandle = await userRepository.findByHandle(idOrCode);
    if (byHandle) return byHandle;

    throw new AppError("User not found", 404);
  },

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const name = input.name?.trim();
    const rawHandle = input.handle?.trim();

    if (!name) {
      throw new AppError("User name is required", 400);
    }
    if (!rawHandle) {
      throw new AppError("User handle is required", 400);
    }

    const handle = normalizeHandle(rawHandle);
    const now = new Date().toISOString();

    return userRepository.createWithNextCode((nextUserCode, existingUsers) => {
      const duplicate = existingUsers.some(
        (u) => u.handle.toLowerCase() === handle.toLowerCase()
      );
      if (duplicate) {
        throw new AppError(`Handle ${handle} is already taken`, 409);
      }

      return {
        id: crypto.randomUUID(),
        userCode: nextUserCode,
        name,
        handle,
        avatar:
          input.avatar?.trim() ||
          "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=240&auto=format&fit=crop&q=80",
        role: input.role?.trim() || "Research Contributor",
        institution: input.institution?.trim() || "Independent Commons",
        bio: input.bio?.trim() || "",
        location: input.location?.trim() || "Global Commons",
        github: input.github?.trim() || "",
        linkedin: input.linkedin?.trim() || "",
        skills: Array.isArray(input.skills)
          ? input.skills.map((s) => s.trim()).filter(Boolean)
          : [],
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
  },

  async updateUser(id: string, input: UpdateUserInput): Promise<UserRecord> {
    const existing = await userRepository.findById(id);
    if (!existing) {
      throw new AppError("User not found", 404);
    }

    if (input.name !== undefined && !input.name.trim()) {
      throw new AppError("User name cannot be empty", 400);
    }

    let nextHandle = existing.handle;
    if (input.handle !== undefined) {
      if (!input.handle.trim()) {
        throw new AppError("User handle cannot be empty", 400);
      }
      nextHandle = normalizeHandle(input.handle);
      if (nextHandle.toLowerCase() !== existing.handle.toLowerCase()) {
        const collision = await userRepository.findByHandle(nextHandle);
        if (collision && collision.id !== id) {
          throw new AppError(`Handle ${nextHandle} is already taken`, 409);
        }
      }
    }

    const updated = await userRepository.update(id, (current) => ({
      ...current,
      name: input.name !== undefined ? input.name.trim() : current.name,
      handle: nextHandle,
      avatar: input.avatar !== undefined ? input.avatar.trim() : current.avatar,
      role: input.role !== undefined ? input.role.trim() : current.role,
      institution:
        input.institution !== undefined
          ? input.institution.trim()
          : current.institution,
      bio: input.bio !== undefined ? input.bio.trim() : current.bio,
      location:
        input.location !== undefined ? input.location.trim() : current.location,
      github: input.github !== undefined ? input.github.trim() : current.github,
      linkedin:
        input.linkedin !== undefined ? input.linkedin.trim() : current.linkedin,
      skills:
        input.skills !== undefined
          ? input.skills.map((s) => s.trim()).filter(Boolean)
          : current.skills,
      verified:
        input.verified !== undefined ? Boolean(input.verified) : current.verified,
      updatedAt: new Date().toISOString(),
    }));

    if (!updated) {
      throw new AppError("User not found", 404);
    }
    return updated;
  },

  async deleteUser(id: string): Promise<void> {
    const deleted = await userRepository.delete(id);
    if (!deleted) {
      throw new AppError("User not found", 404);
    }
  },
};
