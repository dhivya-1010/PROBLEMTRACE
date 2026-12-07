import { NextRequest } from "next/server";
import { supabasePostService } from "@/lib/supabase/postService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const posts = await supabasePostService.listPosts({
      viewerUserId: searchParams.get("userId") || undefined,
      authorId: searchParams.get("authorId") || undefined,
      category: searchParams.get("category") || undefined,
      status: searchParams.get("status") || undefined,
      search: searchParams.get("search") || undefined,
      savedOnly: searchParams.get("savedOnly") === "true",
    });
    return jsonOk(posts);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { authorId: _ignoredAuthorId, ...payload } = body;
    const created = await supabasePostService.createPost(payload);
    return jsonOk(created, 201);
  } catch (err) {
    return jsonError(err);
  }
}
