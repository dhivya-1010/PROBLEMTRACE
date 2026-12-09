import { createClient } from "@/lib/supabase/server";
import { UserProfile } from "@/types";
import { AppError } from "@/lib/utils/apiResponse";

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=240&auto=format&fit=crop&q=80";

export interface DbProfileRow {
  id: string;
  user_code: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  role: string;
  institution: string;
  location: string;
  github_url: string;
  linkedin_url: string;
  skills: string[];
  interests: string[];
  verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbFollowRow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
}

export function mapDbProfileToUserProfile(
  row: DbProfileRow,
  follows: DbFollowRow[],
  viewerId?: string
): UserProfile {
  return {
    id: row.id,
    userCode: row.user_code,
    name: row.display_name || row.username,
    displayName: row.display_name || row.username,
    username: row.username,
    handle: `@${row.username}`,
    avatar: row.avatar_url || DEFAULT_AVATAR,
    role: row.role || "Research Contributor",
    institution: row.institution || "Independent Commons",
    bio: row.bio || "",
    location: row.location || "",
    github: row.github_url || "",
    linkedin: row.linkedin_url || "",
    skills: Array.isArray(row.skills) ? row.skills : [],
    interests: Array.isArray(row.interests) ? row.interests : [],
    verified: Boolean(row.verified),
    followersCount: follows.filter((f) => f.following_id === row.id).length,
    followingCount: follows.filter((f) => f.follower_id === row.id).length,
    problemsCount: 0,
    projectsCount: 0,
    solutionsCount: 0,
    isFollowing: viewerId
      ? follows.some(
          (f) => f.follower_id === viewerId && f.following_id === row.id
        )
      : false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getAuthenticatedUserId(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}

export async function requireAuthenticatedUserId(): Promise<string> {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    throw new AppError("Authentication required", 401);
  }
  return userId;
}

export const supabaseProfileService = {
  async listProfiles(viewerId?: string): Promise<UserProfile[]> {
    const supabase = await createClient();
    const [{ data: profiles, error: pErr }, { data: follows, error: fErr }] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: true }),
        supabase.from("follows").select("*"),
      ]);

    if (pErr) throw new AppError(pErr.message, 500);
    if (fErr) throw new AppError(fErr.message, 500);

    const followRows = (follows || []) as DbFollowRow[];
    return ((profiles || []) as DbProfileRow[]).map((row) =>
      mapDbProfileToUserProfile(row, followRows, viewerId)
    );
  },

  async getProfile(idOrCodeOrUsername: string, viewerId?: string): Promise<UserProfile> {
    const supabase = await createClient();
    const clean = idOrCodeOrUsername.trim();
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        clean
      );

    let query = supabase.from("profiles").select("*");
    if (isUuid) {
      query = query.eq("id", clean);
    } else if (/^USR-\d+$/i.test(clean)) {
      query = query.ilike("user_code", clean);
    } else {
      query = query.eq("username", clean.replace(/^@+/, "").toLowerCase());
    }

    const [{ data: profile, error: pErr }, { data: follows, error: fErr }] =
      await Promise.all([
        query.maybeSingle(),
        supabase.from("follows").select("*"),
      ]);

    if (pErr) throw new AppError(pErr.message, 500);
    if (fErr) throw new AppError(fErr.message, 500);
    if (!profile) throw new AppError("User profile not found", 404);

    return mapDbProfileToUserProfile(
      profile as DbProfileRow,
      (follows || []) as DbFollowRow[],
      viewerId
    );
  },

  async updateOwnProfile(
    targetId: string,
    input: Partial<UserProfile>
  ): Promise<UserProfile> {
    const authUserId = await requireAuthenticatedUserId();
    if (authUserId !== targetId) {
      throw new AppError("You can only edit your own profile", 403);
    }

    const patch: Record<string, unknown> = {};
    if (input.name !== undefined || input.displayName !== undefined) {
      const displayName = (input.displayName ?? input.name ?? "").trim();
      if (!displayName) throw new AppError("Display name cannot be empty", 400);
      patch.display_name = displayName;
    }
    if (input.username !== undefined || input.handle !== undefined) {
      const raw = (input.username ?? input.handle ?? "")
        .trim()
        .replace(/^@+/, "")
        .replace(/\s+/g, "_")
        .toLowerCase();
      if (!/^[a-z0-9._-]{3,30}$/.test(raw)) {
        throw new AppError(
          "Username must be 3-30 characters using letters, numbers, dots, underscores, or hyphens",
          400
        );
      }
      patch.username = raw;
    }
    if (input.bio !== undefined) patch.bio = input.bio.trim();
    if (input.avatar !== undefined) patch.avatar_url = input.avatar.trim() || null;
    if (input.institution !== undefined) patch.institution = input.institution.trim();
    if (input.location !== undefined) patch.location = input.location.trim();
    if (input.github !== undefined) patch.github_url = input.github.trim();
    if (input.linkedin !== undefined) patch.linkedin_url = input.linkedin.trim();
    if (input.skills !== undefined) {
      patch.skills = input.skills.map((s) => s.trim()).filter(Boolean);
    }
    if (input.interests !== undefined) {
      patch.interests = input.interests.map((s) => s.trim()).filter(Boolean);
    }

    const supabase = await createClient();

    const { data: existingProfile, error: existingError } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", authUserId)
      .maybeSingle();

    if (existingError) {
      if (process.env.NODE_ENV === "development") {
        console.error("[updateOwnProfile] lookup error:", existingError.code, existingError.message);
      }
      throw new AppError(existingError.message, 400);
    }

    if (!existingProfile) {
      throw new AppError(
        "Profile record not found for the authenticated user.",
        404
      );
    }

    const { data, error } = await supabase
      .from("profiles")
      .update(patch)
      .eq("id", authUserId)
      .select("*")
      .maybeSingle();

    if (error) {
      if (process.env.NODE_ENV === "development") {
        console.error("[updateOwnProfile] update error:", error.code, error.message);
      }
      if (error.code === "23505") {
        throw new AppError("Username is already taken", 409);
      }
      throw new AppError(error.message, 400);
    }

    if (!data || data.id !== authUserId) {
      throw new AppError(
        "Profile update was blocked by row-level security or no matching profile was updated.",
        403
      );
    }

    const { data: follows } = await supabase.from("follows").select("*");
    return mapDbProfileToUserProfile(
      data as DbProfileRow,
      (follows || []) as DbFollowRow[],
      authUserId
    );
  },

  async searchProfiles(q: string, viewerId?: string): Promise<UserProfile[]> {
    const trimmed = q.trim();
    if (!trimmed) {
      throw new AppError("Search query 'q' is required", 400);
    }

    const supabase = await createClient();
    const pattern = `%${trimmed}%`;
    const [{ data: profiles, error: pErr }, { data: follows, error: fErr }] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .or(`username.ilike.${pattern},display_name.ilike.${pattern},institution.ilike.${pattern}`)
          .limit(20),
        supabase.from("follows").select("*"),
      ]);

    if (pErr) throw new AppError(pErr.message, 500);
    if (fErr) throw new AppError(fErr.message, 500);

    const followRows = (follows || []) as DbFollowRow[];
    return ((profiles || []) as DbProfileRow[]).map((row) =>
      mapDbProfileToUserProfile(row, followRows, viewerId)
    );
  },

  async suggestProfiles(viewerId?: string, limit = 6): Promise<UserProfile[]> {
    const all = await this.listProfiles(viewerId);
    if (!viewerId) return all.slice(0, limit);

    const me = all.find((u) => u.id === viewerId);
    const myTags = new Set(
      [...(me?.skills || []), ...(me?.interests || [])].map((t) =>
        t.toLowerCase()
      )
    );

    const candidates = all.filter((u) => u.id !== viewerId && !u.isFollowing);
    candidates.sort((a, b) => {
      const scoreA = [...a.skills, ...(a.interests || [])].filter((t) =>
        myTags.has(t.toLowerCase())
      ).length;
      const scoreB = [...b.skills, ...(b.interests || [])].filter((t) =>
        myTags.has(t.toLowerCase())
      ).length;
      return scoreB - scoreA;
    });

    return candidates.slice(0, limit);
  },

  async followUser(targetUserId: string) {
    const authUserId = await requireAuthenticatedUserId();
    if (authUserId === targetUserId) {
      throw new AppError("Users cannot follow themselves", 400);
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("follows")
      .insert({ follower_id: authUserId, following_id: targetUserId })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new AppError("Already following this user", 409);
      }
      throw new AppError(error.message, 400);
    }

    const { data: follows } = await supabase.from("follows").select("*");
    const followRows = (follows || []) as DbFollowRow[];
    return {
      follow: data,
      followersCount: followRows.filter((f) => f.following_id === targetUserId).length,
      followingCount: followRows.filter((f) => f.follower_id === authUserId).length,
    };
  },

  async unfollowUser(targetUserId: string) {
    const authUserId = await requireAuthenticatedUserId();
    const supabase = await createClient();
    const { error } = await supabase
      .from("follows")
      .delete()
      .eq("follower_id", authUserId)
      .eq("following_id", targetUserId);

    if (error) throw new AppError(error.message, 400);

    const { data: follows } = await supabase.from("follows").select("*");
    const followRows = (follows || []) as DbFollowRow[];
    return {
      deleted: true,
      followersCount: followRows.filter((f) => f.following_id === targetUserId).length,
      followingCount: followRows.filter((f) => f.follower_id === authUserId).length,
    };
  },

  async getFollowers(targetUserId: string, viewerId?: string): Promise<UserProfile[]> {
    const supabase = await createClient();
    const { data: follows, error: fErr } = await supabase
      .from("follows")
      .select("*");
    if (fErr) throw new AppError(fErr.message, 500);

    const followRows = (follows || []) as DbFollowRow[];
    const followerIds = followRows
      .filter((f) => f.following_id === targetUserId)
      .map((f) => f.follower_id);

    if (followerIds.length === 0) return [];

    const { data: profiles, error: pErr } = await supabase
      .from("profiles")
      .select("*")
      .in("id", followerIds);
    if (pErr) throw new AppError(pErr.message, 500);

    return ((profiles || []) as DbProfileRow[]).map((row) =>
      mapDbProfileToUserProfile(row, followRows, viewerId)
    );
  },

  async getFollowing(targetUserId: string, viewerId?: string): Promise<UserProfile[]> {
    const supabase = await createClient();
    const { data: follows, error: fErr } = await supabase
      .from("follows")
      .select("*");
    if (fErr) throw new AppError(fErr.message, 500);

    const followRows = (follows || []) as DbFollowRow[];
    const followingIds = followRows
      .filter((f) => f.follower_id === targetUserId)
      .map((f) => f.following_id);

    if (followingIds.length === 0) return [];

    const { data: profiles, error: pErr } = await supabase
      .from("profiles")
      .select("*")
      .in("id", followingIds);
    if (pErr) throw new AppError(pErr.message, 500);

    return ((profiles || []) as DbProfileRow[]).map((row) =>
      mapDbProfileToUserProfile(row, followRows, viewerId)
    );
  },
};
