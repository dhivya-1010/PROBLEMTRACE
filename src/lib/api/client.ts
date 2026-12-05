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
export function apiGetUsers(): Promise<UserRecord[]> {
  return requestJson<UserRecord[]>("/api/users");
}

export function apiGetUser(id: string): Promise<UserRecord> {
  return requestJson<UserRecord>(`/api/users/${encodeURIComponent(id)}`);
}

export function apiCreateUser(
  payload: Partial<UserProfile> & { name: string; handle: string }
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

export function apiDeletePost(id: string): Promise<{ deleted: boolean; id: string }> {
  return requestJson<{ deleted: boolean; id: string }>(
    `/api/posts/${encodeURIComponent(id)}`,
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
