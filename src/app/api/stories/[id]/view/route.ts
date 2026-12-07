import { NextRequest } from "next/server";
import { supabaseStoryService } from "@/lib/supabase/storyService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    await supabaseStoryService.recordView(id);
    return jsonOk({ viewed: true });
  } catch (err) {
    return jsonError(err);
  }
}
