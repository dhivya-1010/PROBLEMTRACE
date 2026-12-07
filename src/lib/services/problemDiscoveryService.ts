import { PostItem } from "@/types";
import { postService } from "@/lib/services/postService";
import { AppError } from "@/lib/utils/apiResponse";

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "under", "over",
  "without", "using", "via", "are", "was", "were", "have", "has", "can", "will",
  "per", "all", "new", "low", "high", "cost", "system", "systems", "problem",
]);

function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  return new Set(words);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function normalizeTagSet(values: string[] = []): Set<string> {
  return new Set(
    values
      .map((v) => v.trim().replace(/^#/, "").toLowerCase())
      .filter(Boolean)
  );
}

function computeSimilarity(
  source: {
    title: string;
    description: string;
    category?: string;
    skills?: string[];
    tags?: string[];
  },
  target: PostItem
): { score: number; reasons: string[] } {
  const sourceTokens = tokenize(`${source.title} ${source.description}`);
  const targetTokens = tokenize(`${target.title} ${target.description}`);
  const textScore = jaccard(sourceTokens, targetTokens);

  const sourceSkills = normalizeTagSet(source.skills);
  const targetSkills = normalizeTagSet(target.skills);
  const skillScore = jaccard(sourceSkills, targetSkills);

  const sourceTags = normalizeTagSet(source.tags || source.skills);
  const targetTags = normalizeTagSet(target.tags || target.skills);
  const tagScore = jaccard(sourceTags, targetTags);

  const catA = (source.category || "").toLowerCase();
  const catB = (target.category || "").toLowerCase();
  const categoryMatch =
    catA && catB && (catA === catB || catA.includes(catB) || catB.includes(catA))
      ? 1
      : 0;

  const score =
    textScore * 0.4 +
    skillScore * 0.25 +
    tagScore * 0.15 +
    categoryMatch * 0.2;

  const reasons: string[] = [];
  if (textScore > 0.1) reasons.push("Keyword overlap");
  if (skillScore > 0) reasons.push("Shared required skills");
  if (categoryMatch > 0) reasons.push("Same domain category");

  return { score, reasons };
}

export interface ProblemQueryParams {
  q?: string;
  category?: string;
  status?: string;
  location?: string;
  skill?: string;
  dateRange?: "24h" | "7d" | "30d" | "all";
  sort?: "recent" | "popular";
  page?: number;
  limit?: number;
  viewerUserId?: string;
}

export const problemDiscoveryService = {
  async listProblems(params: ProblemQueryParams = {}) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.max(1, Math.min(50, params.limit || 12));

    const allPosts = await postService.listPosts({
      viewerUserId: params.viewerUserId,
    });

    const keywords = (params.q || "")
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    const nowMs = Date.now();
    const rangeMs =
      params.dateRange === "24h"
        ? 24 * 3600 * 1000
        : params.dateRange === "7d"
        ? 7 * 24 * 3600 * 1000
        : params.dateRange === "30d"
        ? 30 * 24 * 3600 * 1000
        : null;

    let filtered = allPosts.filter((p) => {
      if (
        params.category &&
        params.category !== "All" &&
        !p.category.toLowerCase().includes(params.category.toLowerCase())
      ) {
        return false;
      }

      if (params.status && params.status !== "All" && p.status !== params.status) {
        return false;
      }

      if (
        params.location &&
        !p.location.toLowerCase().includes(params.location.toLowerCase())
      ) {
        return false;
      }

      if (params.skill) {
        const sLower = params.skill.toLowerCase().replace(/^#/, "");
        const hasSkill = p.skills.some((s) =>
          s.toLowerCase().replace(/^#/, "").includes(sLower)
        );
        if (!hasSkill) return false;
      }

      if (rangeMs !== null && p.createdAt) {
        const createdMs = new Date(p.createdAt).getTime();
        if (!Number.isNaN(createdMs) && nowMs - createdMs > rangeMs) {
          return false;
        }
      }

      if (keywords.length > 0) {
        const haystack = [
          p.problemCode || "",
          p.title,
          p.description,
          p.category,
          p.location,
          p.author.name,
          p.author.handle,
          ...p.skills,
          ...(p.tags || []),
        ]
          .join(" ")
          .toLowerCase();

        if (!keywords.every((kw) => haystack.includes(kw))) {
          return false;
        }
      }

      return true;
    });

    if (params.sort === "popular") {
      filtered = [...filtered].sort(
        (a, b) =>
          b.likesCount * 2 +
          b.comments.length * 3 -
          (a.likesCount * 2 + a.comments.length * 3)
      );
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages,
      hasMore: page < totalPages,
    };
  },

  async getProblemById(idOrCode: string, viewerUserId?: string): Promise<PostItem> {
    const all = await postService.listPosts({ viewerUserId });
    const found = all.find(
      (p) =>
        p.id === idOrCode ||
        (p.problemCode && p.problemCode.toLowerCase() === idOrCode.toLowerCase())
    );
    if (!found) {
      throw new AppError("Problem not found", 404);
    }
    return found;
  },

  async getTrendingProblems(viewerUserId?: string, limit = 5) {
    const all = await postService.listPosts({ viewerUserId });
    const nowMs = Date.now();

    const scored = all.map((p) => {
      const createdMs = p.createdAt ? new Date(p.createdAt).getTime() : nowMs;
      const ageHours = Math.max(0, (nowMs - createdMs) / (3600 * 1000));
      const recencyBonus = Math.max(0, 72 - ageHours) * 0.25;
      const score = Number(
        (p.likesCount * 2 + p.comments.length * 3 + recencyBonus).toFixed(2)
      );

      return {
        ...p,
        trendingScore: score,
      };
    });

    scored.sort((a, b) => b.trendingScore - a.trendingScore);

    return {
      items: scored.slice(0, Math.max(1, Math.min(20, limit))),
      formula: "likesCount * 2 + commentsCount * 3 + recencyBonus(72h)",
    };
  },

  async getRelatedProblems(
    idOrCode: string,
    viewerUserId?: string,
    limit = 4
  ) {
    const target = await this.getProblemById(idOrCode, viewerUserId);
    const all = await postService.listPosts({ viewerUserId });

    const ranked = all
      .filter((p) => p.id !== target.id)
      .map((candidate) => {
        const { score, reasons } = computeSimilarity(target, candidate);
        return {
          post: candidate,
          relevanceScore: Math.round(score * 100),
          reasons,
        };
      })
      .filter((r) => r.relevanceScore > 0)
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, Math.max(1, Math.min(10, limit)));

    return {
      method: "keyword-overlap-v1",
      items: ranked,
    };
  },

  async checkDuplicates(
    input: {
      title: string;
      description: string;
      category?: string;
      skills?: string[];
      tags?: string[];
    },
    viewerUserId?: string
  ) {
    if (!input.title?.trim() && !input.description?.trim()) {
      throw new AppError("Title or description is required to check duplicates", 400);
    }

    const all = await postService.listPosts({ viewerUserId });
    const matches = all
      .map((existing) => {
        const { score, reasons } = computeSimilarity(input, existing);
        return {
          post: existing,
          similarityPercent: Math.round(score * 100),
          reasons,
        };
      })
      .filter((m) => m.similarityPercent >= 22)
      .sort((a, b) => b.similarityPercent - a.similarityPercent)
      .slice(0, 3);

    return {
      hasPotentialDuplicates: matches.length > 0,
      matches,
    };
  },
};
