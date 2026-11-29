"use client";

import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { io } from "socket.io-client";
import type { MessageDto } from "@mezbon/shared";
import { api, ApiError } from "@/lib/fetcher";
import { useMe } from "@/lib/hooks";
import type { Locale } from "@/lib/locales";

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

/**
 * Keeps the page live while someone is signed in: the server only says
 * "this changed", and the affected queries refetch through the normal API.
 */
function Realtime() {
  const { data: me } = useMe();
  const queryClient = useQueryClient();
  const userId = me?.id;

  useEffect(() => {
    if (!userId) return;
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket"],
      // Asked for again on every (re)connection, so the token is always fresh. In
      // production the API is on another domain and never sees the session cookie.
      auth: (send) => {
        api<{ token: string }>("/auth/socket-token").then(
          ({ token }) => send({ token }),
          () => send({}),
        );
      },
    });

    socket.on("notification", () => void queryClient.invalidateQueries({ queryKey: ["notifications"] }));
    socket.on("booking", ({ bookingId }: { bookingId: string }) => {
      void queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
    });
    socket.on("message", (message: MessageDto) => {
      queryClient.setQueryData<MessageDto[]>(["messages", message.bookingId], (old) =>
        old && !old.some((m) => m.id === message.id) ? [...old, message] : old,
      );
    });
    // The server drops a socket it cannot authenticate: check the session is still good, then come back.
    socket.on("disconnect", (reason) => {
      if (reason !== "io server disconnect") return;
      api("/me").then(
        () => socket.connect(),
        () => undefined,
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [userId, queryClient]);

  return null;
}

export function Providers({ locale, messages, children }: { locale: Locale; messages: AbstractIntlMessages; children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            // An answer from the API is final; only network failures are worth retrying.
            retry: (failures, error) => !(error instanceof ApiError) && failures < 2,
          },
        },
      }),
  );

  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Tashkent">
      <QueryClientProvider client={queryClient}>
        <Realtime />
        {children}
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
}
