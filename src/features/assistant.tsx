"use client";
import { useRef, useState } from "react";
import { Send, MessageSquare, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tile, PageHeader, Badge } from "@/components/ui/shared";
const scripts = [
  [
    "Where can I find my lab reports?",
    "Open Health Records, then select Lab report. Choose View to read the sample summary.",
  ],
  [
    "How do I schedule a visit?",
    "Open Appointments and choose Schedule appointment. Pick a sample provider, date and time. This only updates the demo calendar.",
  ],
  [
    "Where are my reminders?",
    "Open Medications and use the reminder button on an active medication. You can preview enabled reminders under the bell icon.",
  ],
];
type Thread = { id: number; messages: string[] };
export function Assistant() {
  const [threads, setThreads] = useState<Thread[]>([{ id: 1, messages: [] }]);
  const [active, setActive] = useState(1),
    [draft, setDraft] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const current = threads.find((t) => t.id === active)!;
  function select(id: number) {
    setActive(id);
    setDraft("");
    requestAnimationFrame(() =>
      log.current?.scrollTo(0, log.current.scrollHeight),
    );
  }
  function send(value: string) {
    const question = value.trim();
    if (!question) return;
    const reply =
      scripts.find(([q]) => q === question)?.[1] ??
      "This preview only plays scripted examples. Choose one of the suggested questions to explore the workspace. For health concerns, contact a qualified healthcare professional.";
    setThreads((items) =>
      items.map((t) =>
        t.id === active
          ? { ...t, messages: [...t.messages, question, reply] }
          : t,
      ),
    );
    select(active);
  }
  return (
    <div className="stack">
      <PageHeader
        title="AI Health Assistant"
        subtitle="Scripted preview only. No AI service is connected."
      >
        <Badge tone="purple">Demo chat</Badge>
      </PageHeader>
      <div className="grid items-start gap-5 xl:grid-cols-[235px_1fr]">
        <aside className="panel grid min-w-0 gap-3 p-4">
          <Button
            variant="outline"
            disabled={!current.messages.length}
            onClick={() => {
              const id = threads.length + 1;
              setThreads([{ id, messages: [] }, ...threads]);
              select(id);
            }}
          >
            <Plus />
            New chat
          </Button>
          <h2 className="text-base">Chat history</h2>
          <div className="grid max-h-40 gap-1 overflow-auto xl:max-h-96">
            {threads.map((t) => (
              <button
                key={t.id}
                onClick={() => select(t.id)}
                aria-pressed={active === t.id}
                className="row min-h-11 min-w-0 rounded-xl p-2 hover:bg-cloud aria-pressed:bg-mint"
              >
                <MessageSquare size={16} />
                <span className="truncate">
                  {t.messages[0] || "New conversation"}
                </span>
              </button>
            ))}
          </div>
        </aside>
        <section className="panel min-w-0 p-4 sm:p-6" aria-label="Conversation">
          <div
            role="log"
            ref={log}
            aria-label="Chat messages"
            className="grid max-h-[44dvh] min-h-48 content-start gap-4 overflow-y-auto pb-4"
          >
            <div className="flex gap-3">
              <Tile icon={Sparkles} tone="purple" />
              <p className="max-w-md rounded-2xl rounded-tl-sm bg-cloud px-4 py-3">
                Hi, I’m the MediBridge demo guide. Try a question below to learn
                how to use the workspace.
              </p>
            </div>
            {current.messages.map((message, i) => (
              <p
                key={i}
                className={
                  "max-w-[88%] rounded-2xl px-4 py-3 wrap-anywhere " +
                  (i % 2
                    ? "justify-self-start rounded-tl-sm bg-cloud"
                    : "justify-self-end rounded-tr-sm bg-brand text-white")
                }
              >
                <span className="sr-only">
                  {i % 2 ? "Scripted reply" : "You"}
                </span>
                {message}
              </p>
            ))}
          </div>
          <div className="my-4 flex flex-wrap gap-2">
            {scripts.map(([q]) => (
              <Button
                key={q}
                variant="soft"
                className="max-w-full shrink rounded-2xl py-2 text-left text-[13px]"
                onClick={() => send(q)}
              >
                {q}
              </Button>
            ))}
          </div>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
          >
            <input
              className="field flex-1"
              maxLength={500}
              aria-label="Demo message"
              placeholder="Try a demo message"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button
              type="submit"
              disabled={!draft.trim()}
              size="icon"
              aria-label="Send message"
            >
              <Send />
            </Button>
          </form>
          <p className="mt-3 text-[13px] text-muted">
            Use fictional details only. Chat history clears when you leave this
            page.
          </p>
        </section>
      </div>
      <p className="detail">
        MediBridge AI provides general health information and does not replace
        professional medical advice, diagnosis, or treatment.
      </p>
    </div>
  );
}
