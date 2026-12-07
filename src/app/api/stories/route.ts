import { NextRequest } from "next/server";
import { supabaseStoryService } from "@/lib/supabase/storyService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const groups = await supabaseStoryService.listActiveStories();
    return jsonOk(groups);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await supabaseStoryService.createStory({
      mediaUrl: body.mediaUrl,
      mediaType: body.mediaType,
      caption: body.caption,
    });
    return jsonOk(created, 201);
  } catch (err) {
    return jsonError(err);
  }
}
