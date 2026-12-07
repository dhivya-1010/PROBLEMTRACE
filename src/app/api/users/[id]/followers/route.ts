import { NextRequest } from "next/server";
import { followService } from "@/lib/services/followService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const viewerUserId = searchParams.get("viewerUserId") || undefined;
    const followers = await followService.getFollowers(id, viewerUserId);
    return jsonOk(followers);
  } catch (err) {
    return jsonError(err);
  }
}
