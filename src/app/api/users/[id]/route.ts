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
    const user = await supabaseProfileService.getProfile(id, viewerId ?? undefined);
    return jsonOk(user);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const updated = await supabaseProfileService.updateOwnProfile(id, body);
    return jsonOk(updated);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PUT(request: NextRequest, context: RouteParams) {
  return PATCH(request, context);
}
