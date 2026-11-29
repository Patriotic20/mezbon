"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Lock, SendHorizonal } from "lucide-react";
import { api, type ChatMessage, type Role } from "@/lib/api";
import { useAppT } from "@/lib/i18n-app";
import { inputCls } from "./ui";

/** In-app chat for one request. Before confirmation the server masks contacts. */
export default function Chat({ requestId, me, open }: { requestId: string; me: Role; open: boolean }) {
  const { t, locale } = useAppT();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const listRef = useRef<HTMLOListElement>(null);

  const load = useCallback(() => {
    api.listMessages(requestId).then(setMessages).catch(() => {});
  }, [requestId]);

  useEffect(() => {
    load();
    const id = window.setInterval(load, 5000);
    window.addEventListener("lokafy-mock-change", load);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("lokafy-mock-change", load);
    };
  }, [load]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    setText("");
    const m = await api.sendMessage(requestId, v).catch(() => null);
    if (m) setMessages((ms) => (ms.some((x) => x.id === m.id) ? ms : [...ms, m]));
  };

  const time = (iso: string) =>
    new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale === "ru" ? "ru-RU" : "uz-UZ", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Tashkent",
    }).format(new Date(iso));

  return (
    <section className="card rounded-[24px] p-5 flex flex-col" aria-label={t.request.chat}>
      <h2 className="font-display font-bold text-2xl">{t.request.chat}</h2>
      {!open && (
        <p className="mt-1 text-xs text-muted flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" aria-hidden /> {t.request.chatHiddenNote}
        </p>
      )}
      <ol ref={listRef} className="mt-4 flex flex-col gap-2 max-h-80 overflow-y-auto pr-1" aria-live="polite">
        {messages.length === 0 && <li className="text-sm text-muted">{t.request.chatEmpty}</li>}
        {messages.map((m) =>
          m.from === "system" ? (
            <li key={m.id} className="self-center text-xs text-muted bg-ink/5 rounded-full px-3 py-1">
              {m.text === "confirmed" ? t.request.systemConfirmed : m.text}
            </li>
          ) : (
            <li
              key={m.id}
              className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                m.from === me ? "self-end bg-sun text-navy rounded-br-md" : "self-start bg-ink/5 rounded-bl-md"
              }`}
            >
              <span className="whitespace-pre-wrap break-words">{m.text}</span>
              <span className={`block text-[11px] mt-0.5 ${m.from === me ? "text-navy/70" : "text-muted"}`}>{time(m.at)}</span>
            </li>
          )
        )}
      </ol>
      <form onSubmit={send} className="mt-4 flex gap-2">
        <input
          aria-label={t.request.chatPlaceholder}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.request.chatPlaceholder}
          className={inputCls}
        />
        <button
          type="submit"
          aria-label={t.common.send}
          className="w-12 h-12 shrink-0 rounded-full bg-sun text-navy grid place-items-center hover:bg-sun-deep transition-colors cursor-pointer"
        >
          <SendHorizonal className="w-5 h-5" aria-hidden />
        </button>
      </form>
    </section>
  );
}
