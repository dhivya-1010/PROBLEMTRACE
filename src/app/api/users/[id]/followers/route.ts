import { NextRequest } from "next/server";
import {
  getAuthenticatedUserId,
  supabaseProfileService,
} from "@/lib/supabase/profileFollowService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const viewerId = await getAuthenticatedUserId();
    const followers = await supabaseProfileService.getFollowers(
      id,
      viewerId ?? undefined
    );
    return jsonOk(followers);
  } catch (err) {
    return jsonError(err);
  }
}
