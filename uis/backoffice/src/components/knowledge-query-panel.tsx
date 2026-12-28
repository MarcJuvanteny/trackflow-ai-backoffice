"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";

import { ChatConnectionState, useCxChat } from "@/lib/use-cx-chat";

const EXAMPLE_QUESTIONS = [
  "Where is my order?",
  "What is the standard return window?",
  "Which carrier best covers rural Aragon?",
];

function connectionLabel(state: ChatConnectionState) {
  if (state.status === "open") return "Connected";
  if (state.status === "connecting") return "Connecting...";
  if (state.status === "unauthorized") return "Signed out. Please sign in again";
  return `Reconnecting in ${Math.ceil(state.retryInMs / 1000)}s (attempt ${state.attempt})`;
}

// Hito 10 Parte 2 (CONTEXT10.md): chat con el First-line CX agent por
// WebSocket -- la respuesta se pinta token a token, se puede interrumpir
// (botón "Detener" o escribiendo un mensaje nuevo mientras responde) y la
// conversación se restaura sola al reconectar.
export function KnowledgeQueryPanel() {
  const { messages, connection, isGenerating, notice, send, stop } = useCxChat();
  const [draft, setDraft] = useState("");
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const isOpen = connection.status === "open";
  // El mensaje del agente no existe hasta su primer token, y antes de eso el
  // grafo hace embedding + búsqueda + llamada al modelo (decenas de segundos
  // con un proxy lento): sin este aviso parece que no responde.
  const lastMessage = messages[messages.length - 1];
  const awaitingAnswer =
    lastMessage !== undefined &&
    (lastMessage.role === "user" || (lastMessage.status === "streaming" && !lastMessage.text));

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (send(draft)) setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className="card chat-panel">
      <div className="section-header-row">
        <p className="panel-title">Customer service agent</p>
        <span className="chat-connection-pill" data-state={connection.status} role="status">
          {connectionLabel(connection)}
        </span>
      </div>

      <div className="chat-messages" aria-live="polite">
        {messages.length === 0 ? (
          <p className="knowledge-status">Ask about order tracking, returns or common questions.</p>
        ) : (
          messages.map((message) => (
            <div
              key={message.message_id}
              className={`chat-message chat-message-${message.role}`}
              data-status={message.status}
            >
              <p className="chat-message-text">
                {message.text}
                {message.status === "streaming" ? <span className="chat-caret" aria-hidden="true" /> : null}
              </p>
              {message.status === "interrupted" ? <span className="chat-message-tag">Interrupted</span> : null}
            </div>
          ))
        )}
        {awaitingAnswer && isOpen ? (
          <p className="chat-thinking" role="status">
            The agent is looking for the answer…
          </p>
        ) : null}
        <div ref={listEndRef} />
      </div>

      {notice ? <p className="feedback-error">{notice}</p> : null}

      <form onSubmit={submit} className="chat-composer">
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={
            isGenerating
              ? "Type to interrupt and redirect the answer..."
              : "E.g. What is the standard return window?"
          }
          rows={2}
          disabled={!isOpen}
        />
        <div className="chat-composer-actions">
          {isGenerating ? (
            <button type="button" className="secondary-button" onClick={stop} disabled={!isOpen}>
              Stop
            </button>
          ) : null}
          <button type="submit" className="primary-button" disabled={!isOpen || !draft.trim()}>
            {isGenerating ? "Interrupt and send" : "Send"}
          </button>
        </div>
      </form>

      <div className="knowledge-examples">
        <span>Examples:</span>
        {EXAMPLE_QUESTIONS.map((example) => (
          <button
            key={example}
            type="button"
            className="knowledge-example-chip"
            onClick={() => setDraft(example)}
            disabled={!isOpen}
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
