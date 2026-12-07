"use client";

import React from "react";
import { Users, Terminal } from "lucide-react";
import { UserRecord } from "@/types";

interface DevUserSwitcherProps {
  users: UserRecord[];
  activeUserId: string;
  onSwitchUser: (userId: string) => void;
}

export function DevUserSwitcher({
  users,
  activeUserId,
  onSwitchUser,
}: DevUserSwitcherProps) {
  if (users.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 lg:left-24 z-40 bg-slate-900/95 backdrop-blur-md text-white rounded-xl border border-slate-700 shadow-lg px-3 py-2 flex items-center gap-2.5 text-xs">
      <div className="flex items-center gap-1.5 text-amber-400 font-bold uppercase tracking-wider text-[10px] shrink-0">
        <Terminal className="w-3.5 h-3.5" />
        <span>DEV USER</span>
      </div>
      <div className="flex items-center gap-1.5">
        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <select
          aria-label="Development user switcher"
          value={activeUserId}
          onChange={(e) => onSwitchUser(e.target.value)}
          className="bg-slate-800 text-white text-xs rounded-lg px-2 py-1 border border-slate-700 focus:outline-none focus:border-teal-400 max-w-[200px]"
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.userCode} · {u.name} ({u.handle})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
