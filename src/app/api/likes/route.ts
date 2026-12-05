import { NextRequest } from "next/server";
import { likeService } from "@/lib/services/likeService";
import { AppError, jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await likeService.getLikes({
      postId: searchParams.get("postId") || undefined,
      userId: searchParams.get("userId") || undefined,
    });
    return jsonOk(result);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await likeService.likePost(body.postId, body.userId);
    return jsonOk(result, 201);
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let postId = searchParams.get("postId") || "";
    let userId = searchParams.get("userId") || "";

    if (!postId || !userId) {
      try {
        const body = await request.json();
        postId = postId || body.postId || "";
        userId = userId || body.userId || "";
      } catch {
        // query params only
      }
    }

    if (!postId || !userId) {
      throw new AppError("postId and userId are required", 400);
    }

    const result = await likeService.unlikePost(postId, userId);
    return jsonOk({ deleted: true, ...result });
  } catch (err) {
    return jsonError(err);
  }
}
