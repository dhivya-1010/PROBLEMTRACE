"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  Heart,
  MessageCircle,
  UserPlus,
  Check,
  ArrowRight,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/components/auth/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import type { NotificationItem } from "@/lib/supabase/notificationService";

interface NotificationsDrawerProps {
  onNavigateAction: (v: string) => void;
  onUnreadCountChange?: (count: number) => void;
}

export function NotificationsDrawer({
  onNavigateAction,
  onUnreadCountChange,
}: NotificationsDrawerProps) {
  const { showToast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const supabase = useMemo(() => createClient(), []);

  const [filter, setFilter] = useState<"all" | "likes" | "comments" | "follows">(
    "all"
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      setNotifications([]);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      const json = await res.json();
      if (json.ok && Array.isArray(json.data)) {
        setNotifications(json.data);
      }
    } catch {
      // ignore transient fetch errors
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    const unread = notifications.filter((n) => !n.isRead).length;
    onUnreadCountChange?.(unread);
  }, [notifications, onUnreadCountChange]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setNotifications([]);
      return;
    }

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${user.id}`,
        },
        () => {
          fetchNotifications();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${user.id}`,
        },
        (payload) => {
          const updated = payload.new as { id?: string; is_read?: boolean };
          if (updated?.id) {
            setNotifications((prev) =>
              prev.map((n) =>
                n.id === updated.id
                  ? { ...n, isRead: Boolean(updated.is_read) }
                  : n
              )
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, user?.id, supabase, fetchNotifications]);

  const markAsRead = async (n: NotificationItem) => {
    if (!n.isRead) {
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item))
      );
      try {
        await fetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: n.id }),
        });
      } catch {
        // ignore
      }
    }
    onNavigateAction(n.type === "follow" ? "profile" : "home");
  };

  const markAllRead = async () => {
    if (!notifications.some((n) => !n.isRead)) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        showToast("All notifications marked as read", "success");
      }
    } catch {
      showToast("Failed to mark notifications as read", "error");
    }
  };

  const filtered = notifications.filter((n) => {
    if (filter === "likes") return n.type === "like";
    if (filter === "comments") return n.type === "comment" || n.type === "reply";
    if (filter === "follows") return n.type === "follow";
    return true;
  });

  const renderIcon = (type: string) => {
    if (type === "like") return <Heart className="w-4 h-4 text-rose-500" />;
    if (type === "comment" || type === "reply")
      return <MessageCircle className="w-4 h-4 text-teal-600" />;
    if (type === "follow") return <UserPlus className="w-4 h-4 text-indigo-600" />;
    return <Bell className="w-4 h-4 text-slate-500" />;
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-4 h-4 text-teal-600" />
            <span>Activity &amp; Verification Notifications</span>
          </h1>
          <p className="text-xs text-slate-500">
            Real-time likes, comments, and follower updates
          </p>
        </div>

        <button
          onClick={markAllRead}
          className="text-xs font-semibold text-teal-600 hover:text-teal-700 transition inline-flex items-center gap-1"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Mark all as read</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2">
        {(["all", "likes", "comments", "follows"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
              filter === tab
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 shadow-2xs overflow-hidden">
        {isLoading && notifications.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading notifications...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bell className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              No notifications yet
            </p>
            <p className="text-xs text-slate-500">
              {isAuthenticated
                ? "When someone likes, comments on, or follows your work, it will appear here in real time."
                : "Sign in to view your activity notifications."}
            </p>
          </div>
        ) : (
          filtered.map((n) => (
            <button
              key={n.id}
              onClick={() => markAsRead(n)}
              className={`w-full text-left p-4 flex items-start gap-3.5 hover:bg-slate-50/80 transition ${
                !n.isRead ? "bg-teal-50/40" : ""
              }`}
            >
              <img
                src={n.actorAvatar}
                alt={n.actorName}
                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {n.message}
                  </p>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {n.time}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  {renderIcon(n.type)}
                  <span className="text-[11px] text-slate-500">
                    {n.actorHandle}
                  </span>
                  {!n.isRead && (
                    <span className="w-2 h-2 rounded-full bg-teal-500 ml-auto" />
                  )}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 shrink-0 mt-1" />
            </button>
          ))
        )}
      </div>
    </div>
  );
}
