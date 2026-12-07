import { NextRequest } from "next/server";
import { supabaseProfileService } from "@/lib/supabase/profileFollowService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id: targetUserId } = await params;
    const result = await supabaseProfileService.followUser(targetUserId);
    return jsonOk(result, 201);
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id: targetUserId } = await params;
    const result = await supabaseProfileService.unfollowUser(targetUserId);
    return jsonOk(result);
  } catch (err) {
    return jsonError(err);
  }
}
