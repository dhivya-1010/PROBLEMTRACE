import { NextRequest } from "next/server";
import { supabaseNotificationService } from "@/lib/supabase/notificationService";
import { AppError, jsonError, jsonOk } from "@/lib/utils/apiResponse";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const notifications = await supabaseNotificationService.listNotifications();
    return jsonOk(notifications);
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    if (body.markAll) {
      await supabaseNotificationService.markAllAsRead();
      return jsonOk({ markedAll: true });
    }
    if (!body.id) {
      throw new AppError("Notification id or markAll is required", 400);
    }
    await supabaseNotificationService.markAsRead(body.id);
    return jsonOk({ id: body.id, isRead: true });
  } catch (err) {
    return jsonError(err);
  }
}
