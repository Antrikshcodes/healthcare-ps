"use client";
import { useRef, useState } from "react";
import { Send, MessageSquare, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tile, PageHeader, Badge } from "@/components/ui/shared";

const suggestions = [
  "What are common causes of a headache?",
  "How can I prepare for a doctor appointment?",
  "What questions should I ask my pharmacist about a medicine?",
];
type Thread = { id: number; messages: string[] };

export function Assistant() {
  const [threads, setThreads] = useState<Thread[]>([{ id: 1, messages: [] }]);
  const [active, setActive] = useState(1);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const current = threads.find((t) => t.id === active) ?? threads[0];

  function select(id: number) {
    setActive(id);
    setDraft("");
    requestAnimationFrame(() => log.current?.scrollTo(0, log.current.scrollHeight));
  }

  async function send(value: string) {
    const question = value.trim();
    if (!question || busy) return;
    const history = current.messages;
    const updated = [...history, question];
    setThreads((items) => items.map((t) => t.id === active ? { ...t, messages: updated } : t));
    setDraft("");
    setBusy(true);
    requestAnimationFrame(() => log.current?.scrollTo(0, log.current.scrollHeight));

    const messages = updated.map((content, index) => ({
      role: index % 2 === 0 ? "user" as const : "assistant" as const,
      content,
    }));
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ messages }),
      });
      const payload = await response.json().catch(() => null);
      const reply = response.ok && typeof payload?.reply === "string"
        ? payload.reply
        : typeof payload?.error === "string"
          ? payload.error
          : "The assistant is temporarily unavailable. Please try again.";
      setThreads((items) => items.map((t) => t.id === active
        ? { ...t, messages: [...t.messages, reply] }
        : t));
    } catch {
      setThreads((items) => items.map((t) => t.id === active
        ? { ...t, messages: [...t.messages, "Could not connect to the assistant. Check your connection and retry."] }
        : t));
    } finally {
      setBusy(false);
      requestAnimationFrame(() => log.current?.scrollTo(0, log.current.scrollHeight));
    }
  }

  function newChat() {
    const id = Math.max(0, ...threads.map((thread) => thread.id)) + 1;
    setThreads((items) => [{ id, messages: [] }, ...items]);
    select(id);
  }

  return (
    <div className="stack">
      <PageHeader title="AI Health Assistant" subtitle="General health information with careful, safety-first guidance.">
        <Badge tone="purple">AI assistant</Badge>
      </PageHeader>
      <div className="grid items-start gap-5 xl:grid-cols-[235px_1fr]">
        <aside className="panel grid min-w-0 gap-3 p-4">
          <Button variant="outline" onClick={newChat} disabled={busy}>
            <Plus /> New chat
          </Button>
          <h2 className="text-base">Chat history</h2>
          <div className="grid max-h-40 gap-1 overflow-auto xl:max-h-96">
            {threads.map((thread) => (
              <button key={thread.id} onClick={() => select(thread.id)} aria-pressed={active === thread.id}
                disabled={busy}
                className="row min-h-11 min-w-0 rounded-xl p-2 hover:bg-cloud aria-pressed:bg-mint">
                <MessageSquare size={16} />
                <span className="truncate">{thread.messages[0] || "New conversation"}</span>
              </button>
            ))}
          </div>
        </aside>
        <section className="panel min-w-0 p-4 sm:p-6" aria-label="Conversation">
          <div role="log" ref={log} aria-live="polite" aria-label="Chat messages"
            className="grid max-h-[55dvh] min-h-48 content-start gap-4 overflow-y-auto pb-4">
            <div className="flex gap-3">
              <Tile icon={Sparkles} tone="purple" />
              <p className="max-w-md rounded-2xl rounded-tl-sm bg-cloud px-4 py-3">
                Hi, I’m MediBridge AI. I can share general health information and help you prepare for conversations with healthcare professionals.
              </p>
            </div>
            {current.messages.map((message, index) => (
              <p key={index} className={"max-w-[88%] rounded-2xl px-4 py-3 wrap-anywhere " +
                (index % 2 ? "justify-self-start rounded-tl-sm bg-cloud" : "justify-self-end rounded-tr-sm bg-brand text-white")}>
                <span className="sr-only">{index % 2 ? "Assistant" : "You"}</span>{message}
              </p>
            ))}
            {busy && <p className="justify-self-start rounded-2xl rounded-tl-sm bg-cloud px-4 py-3" role="status">MediBridge is thinking…</p>}
          </div>
          <div className="my-4 flex flex-wrap gap-2">
            {suggestions.map((question) => (
              <Button key={question} variant="soft" disabled={busy}
                className="max-w-full shrink rounded-2xl py-2 text-left text-[13px]"
                onClick={() => send(question)}>{question}</Button>
            ))}
          </div>
          <form className="row" onSubmit={(event) => { event.preventDefault(); void send(draft); }}>
            <input className="field flex-1" maxLength={4000} aria-label="Message the health assistant"
              placeholder="Ask a general health question…" value={draft} disabled={busy}
              onChange={(event) => setDraft(event.target.value)} />
            <Button type="submit" disabled={!draft.trim() || busy} size="icon" aria-label="Send message"><Send /></Button>
          </form>
          <p className="mt-3 text-[13px] text-muted">
            Please avoid sharing identifying details. This assistant does not diagnose or replace medical advice. For urgent symptoms, seek emergency care.
          </p>
        </section>
      </div>
      <p className="detail">MediBridge AI provides general health information and does not replace professional medical advice, diagnosis, or treatment.</p>
    </div>
  );
}
