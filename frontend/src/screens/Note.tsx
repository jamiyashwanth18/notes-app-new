// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { RichTextContent } from "@/lib/rich-text";
import { api } from "@/api/client";

const { ArrowLeft, AlertCircle } = Icons;

// Note: a single note, read with its rich-text formatting preserved (US-007, AC-014).
// There is no routed note id yet (no story has added one), so -- like Space.tsx opens
// a hardcoded space id until routing exists -- this opens a hardcoded note id; every
// other detail (title, content, whether the caller may see it at all) comes from the
// API, never from here.
const DEFAULT_NOTE_ID = "NOTE-4471";

function Btn({ accent, className = "", children, ...rest }) {
  return (
    <button
      type="button"
      className={
        "btn fr inline-flex min-h-11 items-center justify-center gap-2 px-4 text-[11px] uppercase tracking-[0.18em] " +
        className
      }
      style={{
        backgroundColor: accent ? brand.accentColor : "transparent",
        color: brand.primaryColor,
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

export default function Screen() {
  const navigate = useNavigate();
  const [noteId] = React.useState(DEFAULT_NOTE_ID);
  // AC-014: a note's title and content, with its formatting preserved, are shown to
  // every member of its space. state moves from "loading" to "ready" on success, or to
  // "denied" (not a member / no such note) or "error" (anything else) otherwise.
  const [state, setState] = React.useState("loading");
  const [note, setNote] = React.useState(null);
  const [deniedMessage, setDeniedMessage] = React.useState("");

  const load = React.useCallback(() => {
    let cancelled = false;
    setState("loading");
    setNote(null);
    setDeniedMessage("");

    (async () => {
      const { data, error, response } = await api.GET("/notes/{id}", {
        params: { path: { id: noteId } },
      });
      if (cancelled) return;
      if (error || !data) {
        const status = response?.status;
        if (status === 403 || status === 404) {
          setState("denied");
          setDeniedMessage(
            status === 404
              ? "This note does not exist."
              : "You are not a member of the space this note is in.",
          );
        } else {
          setState("error");
        }
        return;
      }
      setNote(data);
      setState("ready");
    })();

    return () => {
      cancelled = true;
    };
  }, [noteId]);

  React.useEffect(() => load(), [load]);

  const css = `.pnl{border:3px solid var(--ink);box-shadow:6px 6px 0 var(--ink)}
.btn{border:3px solid var(--ink);box-shadow:4px 4px 0 var(--ink);transition:transform .12s ease,box-shadow .12s ease}
.btn:hover:not(:disabled){transform:translate(2px,2px);box-shadow:2px 2px 0 var(--ink)}
.btn:active:not(:disabled){transform:translate(4px,4px);box-shadow:none}
.btn:disabled{opacity:.4;box-shadow:none;cursor:not-allowed}
.fr:focus-visible{outline:3px solid var(--ink);outline-offset:3px}`;

  return (
    <div
      className="min-h-full p-5 sm:p-8"
      style={{
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
        "--ink": brand.primaryColor,
      }}
    >
      <style>{css}</style>

      <nav aria-label="Breadcrumb" className="mb-5 text-[11px] uppercase tracking-[0.2em]">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <button
              type="button"
              className="fr underline underline-offset-4"
              onClick={() => navigate("home")}
            >
              Home
            </button>
          </li>
          <li aria-hidden="true" style={{ color: brand.neutralColor }}>
            /
          </li>
          <li>
            <button
              type="button"
              className="fr underline underline-offset-4"
              onClick={() => navigate("space")}
            >
              Space
            </button>
          </li>
        </ol>
      </nav>

      {state === "loading" ? (
        <div aria-busy="true" className="bg-white pnl p-6">
          <p
            className="text-[11px] uppercase tracking-[0.2em]"
            style={{ color: brand.neutralColor }}
          >
            Loading this note…
          </p>
          <div className="mt-5 space-y-3">
            {[90, 76, 84, 58, 70].map((w, i) => (
              <div
                key={i}
                className="h-4 animate-pulse"
                style={{ width: w + "%", backgroundColor: brand.neutralColor, opacity: 0.22 }}
              />
            ))}
          </div>
        </div>
      ) : state === "denied" ? (
        <section className="bg-white pnl p-8" aria-labelledby="denied-h">
          <AlertCircle size={22} aria-hidden="true" />
          <h2 id="denied-h" className="mt-3 text-3xl" style={{ fontFamily: brand.fontHeading }}>
            This note is not open to you
          </h2>
          <p className="mt-3 max-w-[60ch] text-[14px] leading-relaxed">{deniedMessage}</p>
          <div className="mt-6">
            <Btn onClick={() => navigate("space")}>
              <ArrowLeft size={14} aria-hidden="true" /> Back to your spaces
            </Btn>
          </div>
        </section>
      ) : state === "error" ? (
        <section className="bg-white pnl p-8" aria-labelledby="err-h">
          <h2
            id="err-h"
            className="flex items-center gap-3 text-2xl"
            style={{ fontFamily: brand.fontHeading }}
          >
            <AlertCircle size={22} aria-hidden="true" /> This note did not load
          </h2>
          <p className="mt-3 max-w-[60ch] text-[14px] leading-relaxed">
            Something went wrong reaching the server. Nothing was changed.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Btn accent onClick={load}>
              Try again
            </Btn>
            <Btn onClick={() => navigate("space")}>Back to your spaces</Btn>
          </div>
        </section>
      ) : (
        <article className="bg-white pnl p-6 sm:p-8" aria-labelledby="note-title">
          <h1
            id="note-title"
            className="text-4xl leading-[1.05] sm:text-5xl"
            style={{ fontFamily: brand.fontHeading }}
          >
            {note.title}
          </h1>
          <div className="mt-6 max-w-[68ch] text-[15px]">
            <RichTextContent content={note.content} />
          </div>
        </article>
      )}
    </div>
  );
}
