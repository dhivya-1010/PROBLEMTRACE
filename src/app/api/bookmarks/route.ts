import { NextRequest } from "next/server";
import { supabaseEngagementService } from "@/lib/supabase/engagementService";
import { AppError, jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await supabaseEngagementService.getBookmarks({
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
    const created = await supabaseEngagementService.saveBookmark(body.postId);
    return jsonOk(created, 201);
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let postId = searchParams.get("postId") || "";

    if (!postId) {
      try {
        const body = await request.json();
        postId = body.postId || "";
      } catch {
        // query params only
      }
    }

    if (!postId) {
      throw new AppError("postId is required", 400);
    }

    await supabaseEngagementService.removeBookmark(postId);
    return jsonOk({ deleted: true, postId });
  } catch (err) {
    return jsonError(err);
  }
}
