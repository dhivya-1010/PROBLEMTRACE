import { NextRequest } from "next/server";
import {
  getAuthenticatedUserId,
  supabaseProfileService,
} from "@/lib/supabase/profileFollowService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get("limit");
    const limit = limitParam
      ? Math.max(1, Math.min(20, parseInt(limitParam, 10) || 6))
      : 6;
    const viewerId = await getAuthenticatedUserId();
    const suggestions = await supabaseProfileService.suggestProfiles(
      viewerId ?? undefined,
      limit
    );
    return jsonOk(suggestions);
  } catch (err) {
    return jsonError(err);
  }
}
