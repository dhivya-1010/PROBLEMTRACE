import { createClient } from "@/lib/supabase/server";
import { AppError } from "@/lib/utils/apiResponse";
import { formatRelativeTime } from "@/lib/utils/formatTime";

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string | null;
  type: string;
  referenceId: string | null;
  isRead: boolean;
  createdAt: string;
  time: string;
  actorName: string;
  actorHandle: string;
  actorAvatar: string;
  message: string;
}

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80";

interface SupabaseNotificationRow {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  type: string;
  reference_id: string | null;
  is_read: boolean;
  created_at: string;
  actor?: {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

export function formatNotificationMessage(
  type: string,
  actorName: string
): string {
  switch (type) {
    case "like":
      return `${actorName} liked your problem brief`;
    case "comment":
      return `${actorName} commented on your problem brief`;
    case "follow":
      return `${actorName} started following you`;
    case "reply":
      return `${actorName} replied to your comment`;
    default:
      return `${actorName} interacted with your activity`;
  }
}

function mapNotificationRow(row: SupabaseNotificationRow): NotificationItem {
  const actorName =
    row.actor?.display_name || row.actor?.username || "A researcher";
  const actorHandle = row.actor?.username
    ? `@${row.actor.username.replace(/^@/, "")}`
    : "@researcher";

  return {
    id: row.id,
    recipientId: row.recipient_id,
    actorId: row.actor_id,
    type: row.type,
    referenceId: row.reference_id,
    isRead: row.is_read,
    createdAt: row.created_at,
    time: formatRelativeTime(row.created_at),
    actorName,
    actorHandle,
    actorAvatar: row.actor?.avatar_url || DEFAULT_AVATAR,
    message: formatNotificationMessage(row.type, actorName),
  };
}

async function requireAuthenticatedUserId(): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new AppError("Authentication required", 401);
  }
  return data.user.id;
}

export const supabaseNotificationService = {
  async listNotifications(): Promise<NotificationItem[]> {
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("notifications")
      .select(
        `
        id,
        recipient_id,
        actor_id,
        type,
        reference_id,
        is_read,
        created_at,
        actor:profiles!notifications_actor_id_fkey (
          id,
          username,
          display_name,
          avatar_url
        )
      `
      )
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw new AppError(error.message, 500);

    return ((data || []) as unknown as SupabaseNotificationRow[]).map(
      mapNotificationRow
    );
  },

  async markAsRead(id: string): Promise<void> {
    if (!id) throw new AppError("Notification id is required", 400);
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .eq("recipient_id", userId);

    if (error) throw new AppError(error.message, 400);
  },

  async markAllAsRead(): Promise<void> {
    const userId = await requireAuthenticatedUserId();
    const supabase = await createClient();

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("recipient_id", userId)
      .eq("is_read", false);

    if (error) throw new AppError(error.message, 400);
  },
};
