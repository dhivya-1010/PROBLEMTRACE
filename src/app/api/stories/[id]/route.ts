import { NextRequest } from "next/server";
import { supabaseStoryService } from "@/lib/supabase/storyService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

type RouteParams = { params: Promise<{ id: string }> };

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    await supabaseStoryService.deleteStory(id);
    return jsonOk({ deleted: true, id });
  } catch (err) {
    return jsonError(err);
  }
}
