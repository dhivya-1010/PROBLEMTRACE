import { NextRequest } from "next/server";
import { commentService } from "@/lib/services/commentService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const postId = searchParams.get("postId") || undefined;
    const comments = await commentService.listComments(postId);
    return jsonOk(comments);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await commentService.createComment(body);
    return jsonOk(created, 201);
  } catch (err) {
    return jsonError(err);
  }
}
