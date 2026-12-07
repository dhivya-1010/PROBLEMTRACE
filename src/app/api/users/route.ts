import { NextRequest } from "next/server";
import { userService } from "@/lib/services/userService";
import { jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const users = await userService.listUsers(searchParams.get("viewerId") || undefined);
    return jsonOk(users);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await userService.createUser(body);
    return jsonOk(created, 201);
  } catch (err) {
    return jsonError(err);
  }
}
