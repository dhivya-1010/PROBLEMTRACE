import { NextRequest } from "next/server";
import { commentService } from "@/lib/services/commentService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const comment = await commentService.getCommentById(id);
    return jsonOk(comment);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const updated = await commentService.updateComment(id, body);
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
    await commentService.deleteComment(id);
    return jsonOk({ deleted: true, id });
  } catch (err) {
    return jsonError(err);
  }
}
