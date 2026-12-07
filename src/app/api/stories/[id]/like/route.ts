import { NextRequest } from "next/server";
import { supabaseStoryService } from "@/lib/supabase/storyService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const result = await supabaseStoryService.likeStory(id);
    return jsonOk({ liked: true, ...result });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const result = await supabaseStoryService.unlikeStory(id);
    return jsonOk({ liked: false, ...result });
  } catch (err) {
    return jsonError(err);
  }
}
