// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataList } from "@/blocks";

const { Input, Textarea, Label } = UI;

const { Plus, Check, X, Home, Trash, Edit, Download, Upload, ArrowLeft, AlertCircle, CheckCircle } =
  Icons;

// Note: read, edit, tag, attach, delete. Broadsheet look: thick ink rules, offset shadows, serif masthead over mono data.
const NOTE_ID = "NOTE-4471";
const SPACE_NAME = "Grid Operations";
const SPACE_OWNER = "Marta Lindqvist";
const MAX_MB = 25;

const INITIAL_TITLE = "Substation 14 maintenance window, 12 January";
const INITIAL_CONTENT = `# Scope of the window
Work starts at **06:00** on 12 January and bay 3 must be back in service by **16:30**. Feeder 14B stays energised throughout.
- Replace the 33 kV breaker on bay 3
- Draw an oil sample from transformer T2
- Swap the failing RTU battery string
# Standing instructions
Call the control room on extension 4412 before any isolation is made. The signed switching schedule stays on site for the full window.`;

const INITIAL_TAGS = ["outage-planning", "nerc-cip", "substation-14"];

const INITIAL_ATTACHMENTS = [
  {
    id: "att-1",
    title: "switching-schedule-12jan.pdf",
    subtitle: "2.4 MB, uploaded by Marta Lindqvist",
    meta: "11 Dec 2026",
    badge: "PDF",
  },
  {
    id: "att-2",
    title: "sub14-single-line-rev-c.dwg",
    subtitle: "8.1 MB, uploaded by Dan Okonkwo",
    meta: "9 Dec 2026",
    badge: "DWG",
  },
  {
    id: "att-3",
    title: "contractor-briefing.docx",
    subtitle: "640 KB, uploaded by Ilse Brandt",
    meta: "4 Dec 2026",
    badge: "DOC",
  },
  {
    id: "att-4",
    title: "bay3-thermal-scan.png",
    subtitle: "1.9 MB, uploaded by Dan Okonkwo",
    meta: "2 Dec 2026",
    badge: "PNG",
  },
];

const VIEWS = [
  { key: "ready", label: "Ready" },
  { key: "loading", label: "Loading" },
  { key: "error", label: "Load failed" },
  { key: "offline", label: "Offline" },
  { key: "readonly", label: "Not a member" },
];

function inlineMarks(text, base) {
  return text.split("**").map((part, i) =>
    i % 2 === 1 ? (
      <strong key={base + "-" + i} className="font-bold">
        {part}
      </strong>
    ) : (
      <span key={base + "-" + i}>{part}</span>
    ),
  );
}

function Article({ content }) {
  const blocks = [];
  content.split("\n").forEach((line, i) => {
    if (line.startsWith("- ")) {
      const last = blocks[blocks.length - 1];
      if (last && last.kind === "list") last.items.push(line.slice(2));
      else blocks.push({ kind: "list", key: i, items: [line.slice(2)] });
    } else if (line.startsWith("# ")) blocks.push({ kind: "h", key: i, text: line.slice(2) });
    else if (line.trim()) blocks.push({ kind: "p", key: i, text: line });
  });
  return (
    <div className="space-y-6">
      {blocks.map((b) =>
        b.kind === "h" ? (
          <h3 key={b.key} className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
            {b.text}
          </h3>
        ) : b.kind === "list" ? (
          <ul key={b.key} className="space-y-2">
            {b.items.map((it, j) => (
              <li key={j} className="flex gap-3 text-[15px] leading-relaxed">
                <span aria-hidden="true" className="mt-[2px] select-none">
                  —
                </span>
                <span>{inlineMarks(it, b.key + "-" + j)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={b.key} className="max-w-[68ch] text-[15px] leading-relaxed">
            {inlineMarks(b.text, b.key)}
          </p>
        ),
      )}
    </div>
  );
}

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

function MetaItem({ label, value }) {
  return (
    <div className="px-4 py-3">
      <div className="text-[10px] uppercase tracking-[0.2em]" style={{ color: brand.neutralColor }}>
        {label}
      </div>
      <div className="mt-1 text-[13px]" style={{ fontVariantNumeric: "tabular-nums" }}>
        {value}
      </div>
    </div>
  );
}

export default function Screen() {
  const navigate = useNavigate();
  const [view, setView] = React.useState("ready");
  const [editing, setEditing] = React.useState(false);
  const [title, setTitle] = React.useState(INITIAL_TITLE);
  const [content, setContent] = React.useState(INITIAL_CONTENT);
  const [draftTitle, setDraftTitle] = React.useState(INITIAL_TITLE);
  const [draftContent, setDraftContent] = React.useState(INITIAL_CONTENT);
  const [titleError, setTitleError] = React.useState("");
  const [updatedAt, setUpdatedAt] = React.useState("11 Dec 2026, 09:42");
  const [tags, setTags] = React.useState(INITIAL_TAGS);
  const [tagInput, setTagInput] = React.useState("");
  const [tagError, setTagError] = React.useState("");
  const [attachments, setAttachments] = React.useState(INITIAL_ATTACHMENTS);
  const [pending, setPending] = React.useState(null);
  const [uploadError, setUploadError] = React.useState("");
  const [confirming, setConfirming] = React.useState(false);
  const [deleted, setDeleted] = React.useState(false);
  const [toast, setToast] = React.useState("");

  const contentRef = React.useRef(null);
  const fileRef = React.useRef(null);
  const cancelRef = React.useRef(null);

  const offline = view === "offline";
  const canEdit = view !== "readonly";
  const dirty = editing && (draftTitle !== title || draftContent !== content);

  React.useEffect(() => {
    if (!confirming) return;
    const onKey = (e) => {
      if (e.key === "Escape") setConfirming(false);
    };
    document.addEventListener("keydown", onKey);
    if (cancelRef.current) cancelRef.current.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [confirming]);

  const css = `.pnl{border:3px solid var(--ink);box-shadow:6px 6px 0 var(--ink)}
.btn{border:3px solid var(--ink);box-shadow:4px 4px 0 var(--ink);transition:transform .12s ease,box-shadow .12s ease}
.btn:hover:not(:disabled){transform:translate(2px,2px);box-shadow:2px 2px 0 var(--ink)}
.btn:active:not(:disabled){transform:translate(4px,4px);box-shadow:none}
.btn:disabled{opacity:.4;box-shadow:none;cursor:not-allowed}
.fr:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
@keyframes rowin{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
.rowin{animation:rowin .22s ease-out}
@media (prefers-reduced-motion:reduce){.rowin{animation:none}.btn,.btn:hover,.btn:active{transition:none;transform:none}}`;

  function applyFormat(kind) {
    const ta = contentRef.current;
    const v = draftContent;
    const s = ta ? ta.selectionStart : v.length;
    const e = ta ? ta.selectionEnd : v.length;
    let next;
    if (kind === "bold")
      next = v.slice(0, s) + "**" + (v.slice(s, e) || "important") + "**" + v.slice(e);
    else {
      const ls = v.lastIndexOf("\n", s - 1) + 1;
      next = v.slice(0, ls) + (kind === "heading" ? "# " : "- ") + v.slice(ls);
    }
    setDraftContent(next);
    if (ta) ta.focus();
  }

  function startEdit() {
    setDraftTitle(title);
    setDraftContent(content);
    setTitleError("");
    setEditing(true);
  }

  function save() {
    if (!draftTitle.trim()) {
      setTitleError("A note needs a title before it can be saved.");
      return;
    }
    setTitle(draftTitle.trim());
    setContent(draftContent);
    setUpdatedAt("14 Dec 2026, just now");
    setEditing(false);
    setTitleError("");
    setToast("Saved. Members of " + SPACE_NAME + " see this version when they next open the note.");
  }

  function addTag(e) {
    e.preventDefault();
    const t = tagInput.trim().toLowerCase().replace(/\s+/g, "-");
    if (!t) {
      setTagError("Type a tag name, such as outage-planning.");
      return;
    }
    if (tags.includes(t)) {
      setTagError("This note already carries " + t + ".");
      return;
    }
    setTags([...tags, t]);
    setTagInput("");
    setTagError("");
    setToast("Tag " + t + " added to this note.");
  }

  function onFilePicked(e) {
    const f = e.target.files && e.target.files[0];
    setUploadError("");
    setPending(f ? { name: f.name, mb: f.size / 1048576 } : null);
  }

  function upload() {
    if (!pending) {
      setUploadError("Choose a file from your device first.");
      return;
    }
    if (pending.mb > MAX_MB) {
      setUploadError(
        pending.name +
          " is " +
          pending.mb.toFixed(1) +
          " MB. The limit is " +
          MAX_MB +
          " MB per file, so it was not attached. Split the file or link to it in the note.",
      );
      return;
    }
    const ext = (pending.name.split(".").pop() || "file").toUpperCase().slice(0, 4);
    const size =
      pending.mb < 0.1
        ? Math.max(1, Math.round(pending.mb * 1024)) + " KB"
        : pending.mb.toFixed(1) + " MB";
    setAttachments([
      {
        id: "att-" + Date.now(),
        title: pending.name,
        subtitle: size + ", uploaded by Marta Lindqvist",
        meta: "14 Dec 2026",
        badge: ext,
      },
      ...attachments,
    ]);
    setPending(null);
    setUploadError("");
    if (fileRef.current) fileRef.current.value = "";
    setToast(pending.name + " is stored and attached to this note.");
  }

  const headerActions = (
    <div className="flex flex-wrap items-center gap-3">
      {editing ? (
        <>
          <Btn
            onClick={() => {
              setEditing(false);
              setTitleError("");
            }}
          >
            Discard changes
          </Btn>
          <Btn accent onClick={save}>
            <Check size={14} aria-hidden="true" /> Save changes
          </Btn>
        </>
      ) : (
        <>
          <Btn onClick={() => navigate("space")}>
            <ArrowLeft size={14} aria-hidden="true" /> {SPACE_NAME}
          </Btn>
          <Btn accent disabled={offline || !canEdit} onClick={startEdit}>
            <Edit size={14} aria-hidden="true" /> Edit note
          </Btn>
        </>
      )}
    </div>
  );

  return (
    <div
      className="min-h-full p-5 sm:p-8"
      style={{
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
        "--ink": brand.primaryColor,
        "--tw-ring-color": brand.primaryColor,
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
              {SPACE_NAME}
            </button>
          </li>
          <li aria-hidden="true" style={{ color: brand.neutralColor }}>
            /
          </li>
          <li style={{ color: brand.neutralColor }}>{NOTE_ID}</li>
        </ol>
      </nav>

      <header className="mb-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <h1
            className="text-4xl leading-[1.05] sm:text-5xl"
            style={{ fontFamily: brand.fontHeading }}
          >
            {title}
          </h1>
        </div>
        {headerActions}
      </header>

      <div
        className="mb-8 grid grid-cols-2 bg-white pnl sm:grid-cols-4"
        style={{ borderWidth: "3px" }}
      >
        <MetaItem label="Note" value={NOTE_ID} />
        <MetaItem label="Updated" value={updatedAt} />
        <MetaItem label="Author" value={SPACE_OWNER} />
        <MetaItem label="Attachments" value={attachments.length + " files"} />
      </div>

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="rowin mb-6 flex items-start justify-between gap-4 bg-white pnl px-4 py-3"
        >
          <span className="flex items-start gap-3 text-[13px]">
            <CheckCircle size={16} aria-hidden="true" className="mt-[2px] shrink-0" />
            {toast}
          </span>
          <button
            type="button"
            aria-label="Dismiss this message"
            className="fr p-1"
            onClick={() => setToast("")}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {offline ? (
        <p className="mb-6 flex items-start gap-3 bg-white pnl px-4 py-3 text-[13px]">
          <AlertCircle size={16} aria-hidden="true" className="mt-[2px] shrink-0" />
          <span>
            You are offline, so this is the copy loaded at {updatedAt}. Reading works. Editing,
            tagging and uploads need a connection.
          </span>
        </p>
      ) : null}

      {view === "readonly" ? (
        <p className="mb-6 flex items-start gap-3 bg-white pnl px-4 py-3 text-[13px]">
          <AlertCircle size={16} aria-hidden="true" className="mt-[2px] shrink-0" />
          <span>
            Editing is refused: you are not a member of {SPACE_NAME}. {SPACE_OWNER} owns the space
            and can add you from the space members list.
          </span>
        </p>
      ) : null}

      {deleted ? (
        <section className="bg-white pnl p-8" aria-labelledby="gone">
          <h2 id="gone" className="text-3xl" style={{ fontFamily: brand.fontHeading }}>
            Note deleted
          </h2>
          <p className="mt-3 max-w-[60ch] text-[14px] leading-relaxed">
            “{title}” was removed from {SPACE_NAME}. It no longer appears in the space listing for
            any member, and its {attachments.length} attachments went with it.
          </p>
          <div className="mt-6">
            <Btn accent onClick={() => navigate("space")}>
              <ArrowLeft size={14} aria-hidden="true" /> Back to {SPACE_NAME}
            </Btn>
          </div>
        </section>
      ) : view === "loading" ? (
        <div aria-busy="true" className="grid gap-8 lg:grid-cols-3">
          <div className="bg-white pnl p-6 lg:col-span-2">
            <p
              className="text-[11px] uppercase tracking-[0.2em]"
              style={{ color: brand.neutralColor }}
            >
              Fetching note {NOTE_ID}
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
          <div className="bg-white pnl p-6">
            <div className="space-y-3">
              {[60, 80, 45].map((w, i) => (
                <div
                  key={i}
                  className="h-4 animate-pulse"
                  style={{ width: w + "%", backgroundColor: brand.neutralColor, opacity: 0.22 }}
                />
              ))}
            </div>
          </div>
        </div>
      ) : view === "error" ? (
        <section className="bg-white pnl p-8" aria-labelledby="err">
          <h2
            id="err"
            className="flex items-center gap-3 text-2xl"
            style={{ fontFamily: brand.fontHeading }}
          >
            <AlertCircle size={22} aria-hidden="true" /> This note did not load
          </h2>
          <p className="mt-3 max-w-[60ch] text-[14px] leading-relaxed">
            The request for {NOTE_ID} timed out after 30 seconds. Nothing was changed. Your draft
            text, if you had any, is still here.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Btn accent onClick={() => setView("ready")}>
              Try again
            </Btn>
            <Btn onClick={() => navigate("space")}>Back to {SPACE_NAME}</Btn>
          </div>
        </section>
      ) : (
        <div className="grid gap-8 lg:grid-cols-3">
          <section className="bg-white pnl p-6 sm:p-8 lg:col-span-2" aria-labelledby="body-h">
            <div
              className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-[3px] pb-4"
              style={{ borderColor: brand.primaryColor }}
            >
              <h2 id="body-h" className="text-[11px] uppercase tracking-[0.2em]">
                {editing ? "Editing note" : "Note"}
              </h2>
              {dirty ? (
                <span
                  className="px-2 py-1 text-[10px] uppercase tracking-[0.2em]"
                  style={{ backgroundColor: brand.accentColor }}
                >
                  Unsaved changes
                </span>
              ) : (
                <span
                  className="text-[11px]"
                  style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
                >
                  {content.split("\n").length} lines
                </span>
              )}
            </div>

            {editing ? (
              <div className="space-y-5">
                <div>
                  <Label htmlFor="note-title">Title</Label>
                  <Input
                    id="note-title"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    aria-invalid={titleError ? "true" : undefined}
                    aria-describedby={titleError ? "title-err" : undefined}
                    className="mt-2"
                  />
                  {titleError ? (
                    <p id="title-err" className="mt-2 flex items-center gap-2 text-[12px]">
                      <AlertCircle size={14} aria-hidden="true" />
                      {titleError}
                    </p>
                  ) : null}
                </div>

                <div>
                  <Label htmlFor="note-body">Content</Label>
                  <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Formatting">
                    <Btn className="px-3 font-bold" onClick={() => applyFormat("bold")}>
                      Bold
                    </Btn>
                    <Btn className="px-3" onClick={() => applyFormat("heading")}>
                      Heading
                    </Btn>
                    <Btn className="px-3" onClick={() => applyFormat("list")}>
                      Bulleted list
                    </Btn>
                  </div>
                  <p className="mt-2 text-[12px]" style={{ color: brand.neutralColor }}>
                    Headings start with #, list items with a dash, bold text sits between double
                    asterisks.
                  </p>
                  <Textarea
                    id="note-body"
                    ref={contentRef}
                    rows={14}
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                    className="mt-2 text-[14px]"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <Btn accent onClick={save}>
                    <Check size={14} aria-hidden="true" /> Save changes
                  </Btn>
                  <Btn
                    onClick={() => {
                      setEditing(false);
                      setTitleError("");
                    }}
                  >
                    Discard changes
                  </Btn>
                </div>
              </div>
            ) : (
              <Article content={content} />
            )}
          </section>

          <div className="space-y-8">
            <section className="bg-white pnl p-6" aria-labelledby="tags-h">
              <h2 id="tags-h" className="text-[11px] uppercase tracking-[0.2em]">
                Tags
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {tags.length === 0 ? (
                  <li className="text-[13px]" style={{ color: brand.neutralColor }}>
                    No tags yet. Add one so this note shows up in the space filter.
                  </li>
                ) : (
                  tags.map((t) => (
                    <li
                      key={t}
                      className="rowin flex items-center gap-2 px-3 py-2 text-[12px]"
                      style={{ border: "2px solid " + brand.primaryColor }}
                    >
                      {t}
                      {canEdit && !offline ? (
                        <button
                          type="button"
                          aria-label={"Remove tag " + t}
                          className="fr"
                          onClick={() => {
                            setTags(tags.filter((x) => x !== t));
                            setToast("Tag " + t + " removed from this note.");
                          }}
                        >
                          <X size={13} aria-hidden="true" />
                        </button>
                      ) : null}
                    </li>
                  ))
                )}
              </ul>

              {canEdit && !offline ? (
                <form className="mt-5" onSubmit={addTag}>
                  <Label htmlFor="tag-input">Add a tag</Label>
                  <div className="mt-2 flex gap-2">
                    <Input
                      id="tag-input"
                      value={tagInput}
                      placeholder="winter-readiness"
                      onChange={(e) => {
                        setTagInput(e.target.value);
                        setTagError("");
                      }}
                      aria-invalid={tagError ? "true" : undefined}
                      aria-describedby={tagError ? "tag-err" : undefined}
                    />
                    <Btn type="submit" onClick={addTag}>
                      <Plus size={14} aria-hidden="true" /> Add
                    </Btn>
                  </div>
                  {tagError ? (
                    <p id="tag-err" className="mt-2 flex items-center gap-2 text-[12px]">
                      <AlertCircle size={14} aria-hidden="true" />
                      {tagError}
                    </p>
                  ) : null}
                </form>
              ) : null}
            </section>

            <section className="bg-white pnl p-6" aria-labelledby="att-h">
              <h2 id="att-h" className="text-[11px] uppercase tracking-[0.2em]">
                Attachments ({attachments.length})
              </h2>

              <div className="mt-4">
                <DataList
                  items={attachments}
                  layout="rows"
                  state={attachments.length === 0 ? "empty" : "ready"}
                  emptyText={
                    "No files here yet. Attach the switching schedule or a site photo so it travels with the note."
                  }
                  actions={[{ key: "download", label: "Download" }]}
                  onAction={(key, item) =>
                    setToast(
                      offline
                        ? "Downloads need a connection. " +
                            item.title +
                            " will be ready when you reconnect."
                        : "Downloading " + item.title + " from the " + SPACE_NAME + " store.",
                    )
                  }
                  onItemClick={(item) => setToast("Opening " + item.title + " in a new tab.")}
                />
              </div>

              {canEdit && !offline ? (
                <div
                  className="mt-6 border-t-[3px] pt-5"
                  style={{ borderColor: brand.primaryColor }}
                >
                  <Label htmlFor="file-input">Attach a file</Label>
                  <p className="mt-1 text-[12px]" style={{ color: brand.neutralColor }}>
                    Up to {MAX_MB} MB per file. Stored with the space, readable by its members only.
                  </p>
                  <input
                    id="file-input"
                    ref={fileRef}
                    type="file"
                    onChange={onFilePicked}
                    className="fr mt-2 block w-full text-[12px] file:mr-3 file:min-h-10 file:border-[3px] file:px-3 file:text-[11px] file:uppercase file:tracking-[0.18em]"
                    style={{ color: brand.neutralColor }}
                  />
                  {pending ? (
                    <p className="mt-2 text-[12px]" style={{ fontVariantNumeric: "tabular-nums" }}>
                      Ready to upload: {pending.name} ({pending.mb.toFixed(1)} MB)
                    </p>
                  ) : null}
                  {uploadError ? (
                    <p className="mt-2 flex items-start gap-2 text-[12px]" role="alert">
                      <AlertCircle size={14} aria-hidden="true" className="mt-[2px] shrink-0" />
                      {uploadError}
                    </p>
                  ) : null}
                  <div className="mt-3">
                    <Btn onClick={upload}>
                      <Upload size={14} aria-hidden="true" /> Upload file
                    </Btn>
                  </div>
                </div>
              ) : null}
            </section>

            {canEdit ? (
              <section className="bg-white pnl p-6" aria-labelledby="del-h">
                <h2 id="del-h" className="text-[11px] uppercase tracking-[0.2em]">
                  Delete note
                </h2>
                <p className="mt-3 text-[13px] leading-relaxed">
                  Deleting removes this note and its attachments from {SPACE_NAME} for every member.
                  This version keeps no history to restore from.
                </p>
                <div className="mt-4">
                  <Btn disabled={offline} onClick={() => setConfirming(true)}>
                    <Trash size={14} aria-hidden="true" /> Delete note
                  </Btn>
                </div>
              </section>
            ) : null}
          </div>
        </div>
      )}

      <div className="mt-10 border-t-[3px] pt-4" style={{ borderColor: brand.primaryColor }}>
        <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: brand.neutralColor }}>
          Preview state
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              type="button"
              aria-pressed={view === v.key}
              className="fr px-3 py-2 text-[11px] uppercase tracking-[0.15em]"
              style={{
                border: "2px solid " + brand.primaryColor,
                backgroundColor: view === v.key ? brand.primaryColor : "transparent",
                color: view === v.key ? brand.backgroundColor : brand.primaryColor,
              }}
              onClick={() => {
                setView(v.key);
                setEditing(false);
                setDeleted(false);
                setToast("");
              }}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {confirming ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(10,10,10,0.55)" }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setConfirming(false);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="dlg-t"
            aria-describedby="dlg-d"
            className="w-full max-w-md bg-white p-6"
            style={{
              border: "3px solid " + brand.primaryColor,
              boxShadow: "10px 10px 0 " + brand.primaryColor,
            }}
          >
            <h2 id="dlg-t" className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
              Delete this note?
            </h2>
            <p id="dlg-d" className="mt-3 text-[13px] leading-relaxed">
              “{title}” and its {attachments.length} attachments leave {SPACE_NAME} for everyone.
              This cannot be undone.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <Btn ref={cancelRef} onClick={() => setConfirming(false)}>
                Keep note
              </Btn>
              <button ref={cancelRef} type="button" className="hidden" aria-hidden="true" />
              <Btn
                accent
                onClick={() => {
                  setConfirming(false);
                  setDeleted(true);
                  setToast("");
                }}
              >
                <Trash size={14} aria-hidden="true" /> Delete permanently
              </Btn>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
