import { NextRequest } from "next/server";
import { postService } from "@/lib/services/postService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const viewerUserId = searchParams.get("userId") || undefined;
    const post = await postService.getPostById(id, viewerUserId);
    return jsonOk(post);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { viewerUserId, ...patch } = body;
    const updated = await postService.updatePost(id, patch, viewerUserId);
    return jsonOk(updated);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PUT(request: NextRequest, context: RouteParams) {
  return PATCH(request, context);
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    await postService.deletePost(id, searchParams.get("userId") || undefined);
    return jsonOk({ deleted: true, id });
  } catch (err) {
    return jsonError(err);
  }
}
