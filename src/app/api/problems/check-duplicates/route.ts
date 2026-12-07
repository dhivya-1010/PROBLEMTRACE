import { NextRequest } from "next/server";
import { problemDiscoveryService } from "@/lib/services/problemDiscoveryService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await problemDiscoveryService.checkDuplicates(body, body.viewerUserId);
    return jsonOk(result);
  } catch (err) {
    return jsonError(err);
  }
}
