import { NextRequest } from "next/server";
import { supabasePostService } from "@/lib/supabase/postService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const viewerUserId = searchParams.get("userId") || undefined;
    const post = await supabasePostService.getPostById(id, viewerUserId);
    return jsonOk(post);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { viewerUserId: _ignoredViewer, authorId: _ignoredAuthor, ...patch } =
      body;
    const updated = await supabasePostService.updatePost(id, patch);
    return jsonOk(updated);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PUT(request: NextRequest, context: RouteParams) {
  return PATCH(request, context);
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    await supabasePostService.deletePost(id);
    return jsonOk({ deleted: true, id });
  } catch (err) {
    return jsonError(err);
  }
}
