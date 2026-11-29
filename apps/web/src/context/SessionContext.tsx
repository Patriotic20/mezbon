"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, type AppNotification } from "@/lib/api";
import type { Me } from "@/lib/api/client";

interface SessionValue {
  me: Me | null;
  /** False until the first me() call settles; avoids redirect flashes. */
  ready: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  notifications: AppNotification[];
  unread: number;
  markRead: () => Promise<void>;
}

const Ctx = createContext<SessionValue>({
  me: null,
  ready: false,
  refresh: async () => {},
  logout: async () => {},
  notifications: [],
  unread: 0,
  markRead: async () => {},
});

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const refresh = useCallback(async () => {
    const m = await api.me().catch(() => null);
    setMe(m);
    setReady(true);
    if (m) setNotifications(await api.listNotifications().catch(() => []));
    else setNotifications([]);
  }, []);

  useEffect(() => {
    const first = window.setTimeout(refresh, 0);
    const onChange = () => refresh();
    window.addEventListener("lokafy-session-change", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.clearTimeout(first);
      window.removeEventListener("lokafy-session-change", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [refresh]);

  // Poll notifications while signed in.
  useEffect(() => {
    if (!me) return;
    const id = window.setInterval(async () => {
      setNotifications(await api.listNotifications().catch(() => []));
    }, 15_000);
    const onMock = async () => setNotifications(await api.listNotifications().catch(() => []));
    window.addEventListener("lokafy-mock-change", onMock);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("lokafy-mock-change", onMock);
    };
  }, [me]);

  const logout = useCallback(async () => {
    await api.logout();
    setMe(null);
    setNotifications([]);
  }, []);

  const markRead = useCallback(async () => {
    await api.markNotificationsRead();
    setNotifications((n) => n.map((x) => ({ ...x, read: true })));
  }, []);

  return (
    <Ctx.Provider
      value={{
        me,
        ready,
        refresh,
        logout,
        notifications,
        unread: notifications.filter((n) => !n.read).length,
        markRead,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useSession() {
  return useContext(Ctx);
}
