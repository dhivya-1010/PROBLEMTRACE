import { NextRequest } from "next/server";
import { followService } from "@/lib/services/followService";
import { AppError, jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: targetUserId } = await params;
    const body = await request.json();
    const followerId = body.followerId || "";
    const result = await followService.followUser(followerId, targetUserId);
    return jsonOk(result, 201);
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: targetUserId } = await params;
    const { searchParams } = new URL(request.url);
    let followerId = searchParams.get("followerId") || "";

    if (!followerId) {
      try {
        const body = await request.json();
        followerId = body.followerId || "";
      } catch {
        // query params only
      }
    }

    if (!followerId) {
      throw new AppError("followerId is required", 400);
    }

    const result = await followService.unfollowUser(followerId, targetUserId);
    return jsonOk({ deleted: true, ...result });
  } catch (err) {
    return jsonError(err);
  }
}
