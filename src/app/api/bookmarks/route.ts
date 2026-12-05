import { NextRequest } from "next/server";
import { bookmarkService } from "@/lib/services/bookmarkService";
import { AppError, jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await bookmarkService.getBookmarks({
      userId: searchParams.get("userId") || undefined,
      postId: searchParams.get("postId") || undefined,
    });
    return jsonOk(result);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await bookmarkService.saveBookmark(body.postId, body.userId);
    return jsonOk(created, 201);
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

    await bookmarkService.removeBookmark(postId, userId);
    return jsonOk({ deleted: true, postId, userId });
  } catch (err) {
    return jsonError(err);
  }
}
