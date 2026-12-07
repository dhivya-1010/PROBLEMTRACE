import { NextRequest } from "next/server";
import { supabaseStoryService } from "@/lib/supabase/storyService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const viewers = await supabaseStoryService.getStoryViewers(id);
    return jsonOk(viewers);
  } catch (err) {
    return jsonError(err);
  }
}
