import {
  CommentItem,
  LikeRecord,
  BookmarkRecord,
  PostCdevMatch,
  PostConstraint,
  PostItem,
  UserProfile,
  UserRecord,
} from "@/types";

interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  const payload = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !payload.ok || payload.data === undefined) {
    throw new Error(payload.error || `Request failed (${res.status})`);
  }
  return payload.data;
}

// Users API
export function apiGetUsers(viewerId?: string): Promise<UserRecord[]> {
  const query = viewerId ? `?viewerId=${encodeURIComponent(viewerId)}` : "";
  return requestJson<UserRecord[]>(`/api/users${query}`);
}

export function apiGetUser(id: string, viewerId?: string): Promise<UserRecord> {
  const query = viewerId ? `?viewerId=${encodeURIComponent(viewerId)}` : "";
  return requestJson<UserRecord>(`/api/users/${encodeURIComponent(id)}${query}`);
}

export function apiCreateUser(
  payload: Partial<UserProfile> & { name?: string; handle?: string; displayName?: string; username?: string }
): Promise<UserRecord> {
  return requestJson<UserRecord>("/api/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function apiUpdateUser(
  id: string,
  payload: Partial<UserProfile>
): Promise<UserRecord> {
  return requestJson<UserRecord>(`/api/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function apiDeleteUser(id: string): Promise<{ deleted: boolean; id: string }> {
  return requestJson<{ deleted: boolean; id: string }>(
    `/api/users/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

export function apiSearchUsers(query: string, viewerId?: string): Promise<UserRecord[]> {
  const params = new URLSearchParams({ q: query });
  if (viewerId) params.set("viewerId", viewerId);
  return requestJson<UserRecord[]>(`/api/users/search?${params.toString()}`);
}

export function apiGetUserSuggestions(viewerId: string): Promise<UserRecord[]> {
  return requestJson<UserRecord[]>(`/api/users/suggestions?viewerId=${encodeURIComponent(viewerId)}`);
}

export function apiFollowUser(targetId: string, followerId: string) {
  return requestJson<{ follow: { id: string }; followersCount: number; followingCount: number }>(
    `/api/users/${encodeURIComponent(targetId)}/follow`,
    { method: "POST", body: JSON.stringify({ followerId }) }
  );
}

export function apiUnfollowUser(targetId: string, followerId: string) {
  return requestJson<{ followersCount: number; followingCount: number }>(
    `/api/users/${encodeURIComponent(targetId)}/follow?followerId=${encodeURIComponent(followerId)}`,
    { method: "DELETE" }
  );
}

export function apiGetFollowers(userId: string): Promise<UserRecord[]> {
  return requestJson<UserRecord[]>(`/api/users/${encodeURIComponent(userId)}/followers`);
}

export function apiGetFollowing(userId: string): Promise<UserRecord[]> {
  return requestJson<UserRecord[]>(`/api/users/${encodeURIComponent(userId)}/following`);
}

// Posts API
export interface CreatePostPayload {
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

export interface UpdatePostPayload {
  title?: string;
  description?: string;
  category?: string;
  status?: "Open" | "Exploring" | "In Validation" | "Solved";
  image?: string;
  imageCaption?: string;
  skills?: string[];
  constraints?: PostConstraint[];
  location?: string;
  viewerUserId?: string;
}

export function apiGetPosts(viewerUserId?: string): Promise<PostItem[]> {
  const qs = viewerUserId ? `?userId=${encodeURIComponent(viewerUserId)}` : "";
  return requestJson<PostItem[]>(`/api/posts${qs}`);
}

export function apiGetPost(id: string, viewerUserId?: string): Promise<PostItem> {
  const qs = viewerUserId ? `?userId=${encodeURIComponent(viewerUserId)}` : "";
  return requestJson<PostItem>(`/api/posts/${encodeURIComponent(id)}${qs}`);
}

export function apiCreatePost(payload: CreatePostPayload): Promise<PostItem> {
  return requestJson<PostItem>("/api/posts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function apiUpdatePost(
  id: string,
  payload: UpdatePostPayload
): Promise<PostItem> {
  return requestJson<PostItem>(`/api/posts/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function apiDeletePost(id: string, userId: string): Promise<{ deleted: boolean; id: string }> {
  return requestJson<{ deleted: boolean; id: string }>(
    `/api/posts/${encodeURIComponent(id)}?userId=${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
}

// Comments API
export function apiGetComments(postId?: string): Promise<CommentItem[]> {
  const qs = postId ? `?postId=${encodeURIComponent(postId)}` : "";
  return requestJson<CommentItem[]>(`/api/comments${qs}`);
}

export function apiCreateComment(payload: {
  postId: string;
  authorId: string;
  text: string;
}): Promise<CommentItem> {
  return requestJson<CommentItem>("/api/comments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function apiUpdateComment(
  id: string,
  payload: { text?: string; likes?: number }
): Promise<CommentItem> {
  return requestJson<CommentItem>(`/api/comments/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function apiDeleteComment(
  id: string
): Promise<{ deleted: boolean; id: string }> {
  return requestJson<{ deleted: boolean; id: string }>(
    `/api/comments/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

// Likes API
export function apiGetLikes(postId?: string, userId?: string) {
  const params = new URLSearchParams();
  if (postId) params.set("postId", postId);
  if (userId) params.set("userId", userId);
  const qs = params.toString() ? `?${params.toString()}` : "";
  return requestJson<{ likes: LikeRecord[]; count: number }>(`/api/likes${qs}`);
}

export function apiLikePost(postId: string, userId: string) {
  return requestJson<{ like: LikeRecord; likesCount: number }>("/api/likes", {
    method: "POST",
    body: JSON.stringify({ postId, userId }),
  });
}

export function apiUnlikePost(postId: string, userId: string) {
  return requestJson<{ deleted: boolean; likesCount: number }>(
    `/api/likes?postId=${encodeURIComponent(postId)}&userId=${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
}

// Bookmarks API
export function apiGetBookmarks(userId?: string, postId?: string) {
  const params = new URLSearchParams();
  if (userId) params.set("userId", userId);
  if (postId) params.set("postId", postId);
  const qs = params.toString() ? `?${params.toString()}` : "";
  return requestJson<{
    bookmarks: BookmarkRecord[];
    count: number;
    posts: PostItem[];
  }>(`/api/bookmarks${qs}`);
}

export function apiSaveBookmark(postId: string, userId: string) {
  return requestJson<BookmarkRecord>("/api/bookmarks", {
    method: "POST",
    body: JSON.stringify({ postId, userId }),
  });
}

export function apiRemoveBookmark(postId: string, userId: string) {
  return requestJson<{ deleted: boolean; postId: string; userId: string }>(
    `/api/bookmarks?postId=${encodeURIComponent(postId)}&userId=${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
}

// User Discovery API
export function apiGetSuggestedUsers(
  userId?: string,
  limit = 6
): Promise<UserProfile[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (userId) params.set("userId", userId);
  return requestJson<UserProfile[]>(`/api/users/suggestions?${params.toString()}`);
}

// Problem Discovery API
export interface ProblemSearchParams {
  q?: string;
  category?: string;
  status?: string;
  location?: string;
  skill?: string;
  dateRange?: "24h" | "7d" | "30d" | "all";
  sort?: "recent" | "popular";
  page?: number;
  limit?: number;
  userId?: string;
}

export function apiSearchProblems(params: ProblemSearchParams) {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.category && params.category !== "All") qs.set("category", params.category);
  if (params.status && params.status !== "All") qs.set("status", params.status);
  if (params.location) qs.set("location", params.location);
  if (params.skill) qs.set("skill", params.skill);
  if (params.dateRange && params.dateRange !== "all") qs.set("dateRange", params.dateRange);
  if (params.sort) qs.set("sort", params.sort);
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.userId) qs.set("userId", params.userId);
  return requestJson<{
    items: PostItem[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
  }>(`/api/problems/search?${qs.toString()}`);
}

export function apiGetTrendingProblems(viewerUserId?: string, limit = 4) {
  const qs = new URLSearchParams({ limit: String(limit) });
  if (viewerUserId) qs.set("userId", viewerUserId);
  return requestJson<{
    items: (PostItem & { trendingScore: number })[];
    formula: string;
  }>(`/api/problems/trending?${qs.toString()}`);
}

export function apiGetRelatedProblems(
  postId: string,
  viewerUserId?: string,
  limit = 3
) {
  const qs = new URLSearchParams({ limit: String(limit) });
  if (viewerUserId) qs.set("userId", viewerUserId);
  return requestJson<{
    method: string;
    items: { post: PostItem; relevanceScore: number; reasons: string[] }[];
  }>(`/api/problems/${encodeURIComponent(postId)}/related?${qs.toString()}`);
}

export function apiCheckDuplicateProblems(payload: {
  title: string;
  description: string;
  category?: string;
  skills?: string[];
  viewerUserId?: string;
}) {
  return requestJson<{
    hasPotentialDuplicates: boolean;
    matches: { post: PostItem; similarityPercent: number; reasons: string[] }[];
  }>("/api/problems/check-duplicates", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
