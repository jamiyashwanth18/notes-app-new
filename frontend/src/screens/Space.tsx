// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataForm, DataList } from "@/blocks";
import { api } from "@/api/client";
import { RichTextEditor } from "@/lib/rich-text";

const { Button, Input, Label, Select, Badge, Tabs, Empty } = UI;

const { Plus, X, Users, Clock, AlertCircle, CheckCircle } = Icons;

// Space — browse folders, notes and tags inside a team space; manage members as owner.
// AC-012: opening a space you do not belong to refuses access and shows no content.
// AC-013: a member reads and edits the notes of a space they belong to, per their role.
const VIEWER = { display_name: "Mara Lindqvist", email: "mara.lindqvist@northgrid.co" };

// Decorative directory of the caller's own spaces for the switcher; the content of
// whichever one is opened, and whether it is refused, comes from the API (GET
// /spaces/{id}, GET /spaces/{id}/notes), never from this list.
const SPACES0 = [
  { id: "spc-grid", name: "Grid Operations", owner: "Mara Lindqvist", created_at: "14 Mar 2026" },
  {
    id: "spc-onb",
    name: "Customer Onboarding",
    owner: "Priya Raghunathan",
    created_at: "2 Jun 2026",
  },
  { id: "spc-fld", name: "Field Safety", owner: "Mara Lindqvist", created_at: "1 Dec 2026" },
  { id: "spc-leg", name: "Legal and Compliance", owner: "Priya Raghunathan", linked: true },
];

const MEMBERS0 = [
  {
    id: "m-1",
    space_id: "spc-grid",
    display_name: "Mara Lindqvist",
    email: "mara.lindqvist@northgrid.co",
    space_role: "Owner",
    created_at: "14 Mar 2026",
  },
  {
    id: "m-2",
    space_id: "spc-grid",
    display_name: "Tomas Brauer",
    email: "tomas.brauer@northgrid.co",
    space_role: "Member",
    created_at: "20 Mar 2026",
  },
  {
    id: "m-3",
    space_id: "spc-grid",
    display_name: "Aiko Tanaka",
    email: "aiko.tanaka@northgrid.co",
    space_role: "Member",
    created_at: "4 Jul 2026",
  },
  {
    id: "m-4",
    space_id: "spc-grid",
    display_name: "Ruth Mbeki",
    email: "ruth.mbeki@northgrid.co",
    space_role: "Member",
    created_at: "19 Sep 2026",
  },
  {
    id: "m-5",
    space_id: "spc-grid",
    display_name: "Jonas Kelleher",
    email: "jonas.kelleher@northgrid.co",
    space_role: "Member",
    created_at: "11 Dec 2026",
  },
  {
    id: "m-6",
    space_id: "spc-onb",
    display_name: "Priya Raghunathan",
    email: "priya.raghunathan@northgrid.co",
    space_role: "Owner",
    created_at: "2 Jun 2026",
  },
  {
    id: "m-7",
    space_id: "spc-onb",
    display_name: "Sofie Dahl",
    email: "sofie.dahl@northgrid.co",
    space_role: "Member",
    created_at: "2 Jun 2026",
  },
  {
    id: "m-8",
    space_id: "spc-fld",
    display_name: "Mara Lindqvist",
    email: "mara.lindqvist@northgrid.co",
    space_role: "Owner",
    created_at: "1 Dec 2026",
  },
];

const TOP_LEVEL = "Top level of the space";

export default function Screen() {
  const navigate = useNavigate();
  const ink = brand.primaryColor;
  const hard = { border: `3px solid ${ink}`, borderRadius: 0 };
  const lift = { ...hard, boxShadow: `6px 6px 0 ${ink}`, backgroundColor: "#ffffff" };
  const mono = { fontFamily: brand.fontBody, fontVariantNumeric: "tabular-nums" };
  const focus =
    "outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

  const [spaces, setSpaces] = React.useState(SPACES0);
  const [spaceId, setSpaceId] = React.useState("spc-grid");
  const [members, setMembers] = React.useState(MEMBERS0);
  const [tab, setTab] = React.useState("notes");
  const [folderId, setFolderId] = React.useState("all");
  const [tag, setTag] = React.useState(null);
  const [composing, setComposing] = React.useState(false);
  const [noteTitle, setNoteTitle] = React.useState("");
  const [noteFolder, setNoteFolder] = React.useState(TOP_LEVEL);
  const [noteTags, setNoteTags] = React.useState("");
  const [noteContent, setNoteContent] = React.useState("");
  const [noteError, setNoteError] = React.useState("");
  const [noteSaving, setNoteSaving] = React.useState(false);
  const [creatingSpace, setCreatingSpace] = React.useState(false);
  const [moving, setMoving] = React.useState(null);
  const [moveTo, setMoveTo] = React.useState(TOP_LEVEL);
  const [confirmNote, setConfirmNote] = React.useState(null);
  const [confirmMember, setConfirmMember] = React.useState(null);
  const [flash, setFlash] = React.useState(null);
  const [memberError, setMemberError] = React.useState("");
  const [removeError, setRemoveError] = React.useState("");
  const [deleteNoteError, setDeleteNoteError] = React.useState("");
  const [deletingNote, setDeletingNote] = React.useState(false);

  // AC-012 / AC-013: access to a space, and its notes, is decided by the API, not by
  // anything held locally. accessState starts "loading" on every space (and every
  // mount), moves to "denied" when GET /spaces/{id} refuses the caller, or to
  // "granted" with the caller's role (AC-013) once it succeeds.
  const [accessState, setAccessState] = React.useState("loading");
  const [accessMessage, setAccessMessage] = React.useState("");
  const [spaceData, setSpaceData] = React.useState(null);
  const [notesState, setNotesState] = React.useState("loading");
  const [notes, setNotes] = React.useState([]);

  React.useEffect(() => {
    let cancelled = false;
    setAccessState("loading");
    setAccessMessage("");
    setSpaceData(null);
    setNotesState("loading");
    setNotes([]);
    setFolderId("all");
    setTag(null);
    setComposing(false);
    setConfirmNote(null);
    setDeleteNoteError("");
    setMoving(null);

    (async () => {
      const { data, error, response } = await api.GET("/spaces/{id}", {
        params: { path: { id: spaceId } },
      });
      if (cancelled) return;
      if (error || !data) {
        const status = response?.status;
        setAccessState("denied");
        setAccessMessage(
          status === 404
            ? "This space does not exist."
            : "You are not a member of this space, so its folders, notes and attachments are not shown to you.",
        );
        return;
      }
      setSpaceData(data);
      setAccessState("granted");

      const notesRes = await api.GET("/spaces/{id}/notes", {
        params: { path: { id: spaceId } },
      });
      if (cancelled) return;
      if (notesRes.error || !notesRes.data) {
        setNotesState("error");
        return;
      }
      setNotes(notesRes.data.notes);
      setNotesState("ready");
    })();

    return () => {
      cancelled = true;
    };
  }, [spaceId]);

  const localSpace = spaces.find((s) => s.id === spaceId) || spaces[0];
  const spaceName = spaceData?.name || localSpace.name;
  const role = spaceData?.role || null;
  const isOwner = role === "owner";
  const spaceMembers = members.filter((m) => m.space_id === spaceId);
  const allTags = Array.from(new Set(notes.flatMap((n) => n.tags || [])));
  const spaceFolders = Array.from(new Set(notes.map((n) => n.folder).filter(Boolean)));

  const visible = notes.filter(
    (n) =>
      (folderId === "all" || (folderId === "top" ? !n.folder : n.folder === folderId)) &&
      (!tag || (n.tags || []).includes(tag)),
  );

  const openSpace = (id) => {
    setSpaceId(id);
    setTab("notes");
    setFlash(null);
  };

  // AC-014: a title and rich-text content (headings, bold, lists) are saved as a note
  // in this space, with its formatting preserved, and are visible to other members.
  const openComposer = () => {
    setComposing(true);
    setConfirmNote(null);
    setNoteTitle("");
    setNoteFolder(TOP_LEVEL);
    setNoteTags("");
    setNoteContent("");
    setNoteError("");
  };

  const submitNote = async (e) => {
    e.preventDefault();
    const title = noteTitle.trim();
    if (!title) {
      setNoteError("Provide a title for the note.");
      return;
    }
    setNoteError("");
    setNoteSaving(true);
    const folder = noteFolder && noteFolder !== TOP_LEVEL ? noteFolder : null;
    const tags = noteTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const { data, error, response } = await api.POST("/spaces/{id}/notes", {
      params: { path: { id: spaceId } },
      body: { title, content: noteContent, folder, tags },
    });
    setNoteSaving(false);
    if (error || !data) {
      const status = response?.status;
      setNoteError(
        status === 400
          ? "Provide a title for the note."
          : status === 403
            ? "You are not a member of this space."
            : status === 404
              ? "Space not found."
              : "Could not save that note. Try again.",
      );
      return;
    }
    setNotes((prev) => [data, ...prev]);
    setComposing(false);
    setFolderId("all");
    setTag(null);
    setFlash("Note saved to " + (data.folder || TOP_LEVEL.toLowerCase()) + ".");
  };

  const createSpace = (v) => {
    const id = "spc-" + Date.now();
    setSpaces([
      ...spaces,
      { id, name: v.name, owner: VIEWER.display_name, created_at: "14 Dec 2026" },
    ]);
    setMembers([
      ...members,
      {
        id: "m-" + Date.now(),
        space_id: id,
        display_name: VIEWER.display_name,
        email: VIEWER.email,
        space_role: "Owner",
        created_at: "14 Dec 2026",
      },
    ]);
    setCreatingSpace(false);
    openSpace(id);
    setFlash("Space created. You are its owner.");
  };

  // AC-010: adding an authorised user makes them a member here and the space now
  // appears in their own list of spaces (GET /spaces), handled server-side.
  const addMember = async (v) => {
    setMemberError("");
    const { data, error, response } = await api.POST("/spaces/{id}/members", {
      params: { path: { id: spaceId } },
      body: { userId: String(v.user_id || "").trim() },
    });
    if (error || !data) {
      const status = response?.status;
      setMemberError(
        status === 409
          ? "That person is already a member of this space."
          : status === 404
            ? "No authorised user has that ID."
            : status === 403
              ? "Only this space's owner can add members."
              : "Could not add that member. Try again.",
      );
      return;
    }
    setMembers((prev) => [
      ...prev,
      {
        id: data.userId,
        space_id: data.spaceId,
        display_name: data.email
          .split("@")[0]
          .replace(/[._]/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()),
        email: data.email,
        space_role: data.role === "owner" ? "Owner" : "Member",
        created_at: "14 Dec 2026",
      },
    ]);
    setFlash(data.email + " can now open this space.");
  };

  // AC-017: deleting a note removes it from the space, server-side, so it no longer
  // appears in its listing for any member. A refused deletion leaves the note as it
  // was and shows why.
  const deleteNote = async () => {
    const target = confirmNote;
    if (!target) return;
    setDeleteNoteError("");
    setDeletingNote(true);
    const { error, response } = await api.DELETE("/notes/{id}", {
      params: { path: { id: target.id } },
    });
    setDeletingNote(false);
    if (error) {
      const status = response?.status;
      setDeleteNoteError(
        status === 404
          ? "This note no longer exists."
          : status === 403
            ? "You are not a member of this space."
            : "Could not delete that note. Try again.",
      );
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== target.id));
    setFlash("“" + target.title + "” deleted.");
    setConfirmNote(null);
  };

  // AC-011: removing a member revokes their access to the space and its notes, and
  // the space stops appearing in their list of spaces, handled server-side.
  const removeMember = async () => {
    const target = confirmMember;
    if (!target) return;
    setRemoveError("");
    const { error, response } = await api.DELETE("/spaces/{id}/members/{user_id}", {
      params: { path: { id: spaceId, user_id: target.id } },
    });
    if (error) {
      const status = response?.status;
      setRemoveError(
        status === 404
          ? "This person is not a member of this space."
          : status === 403
            ? "Only this space's owner can remove members."
            : "Could not remove that member. Try again.",
      );
      return;
    }
    setMembers((prev) => prev.filter((m) => m.id !== target.id));
    setFlash(target.display_name + " removed from " + spaceName + ".");
    setConfirmMember(null);
  };

  const btnPrimary = {
    backgroundColor: brand.accentColor,
    color: ink,
    border: `3px solid ${ink}`,
    borderRadius: 0,
    boxShadow: `5px 5px 0 ${ink}`,
  };
  const btnPlain = {
    backgroundColor: "transparent",
    color: ink,
    border: `3px solid ${ink}`,
    borderRadius: 0,
  };
  const label = {
    ...mono,
    color: brand.neutralColor,
    letterSpacing: "0.14em",
    fontSize: "11px",
    textTransform: "uppercase",
  };

  const noteItems = visible.map((n) => ({
    id: n.id,
    title: n.title,
    subtitle: (n.content || "").slice(0, 110) || "No body yet.",
    meta: (n.tags || []).length ? n.tags.map((t) => "#" + t).join(" ") : "No tags",
    badge: n.folder || TOP_LEVEL,
  }));

  return (
    <div
      className="min-h-screen px-4 py-8 sm:px-8"
      style={{ backgroundColor: brand.backgroundColor, color: ink, fontFamily: brand.fontBody }}
    >
      <style>{`@keyframes slabIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.slab{animation:slabIn .18s ease-out}
@media (prefers-reduced-motion:reduce){.slab{animation:none}}`}</style>

      <div className="mx-auto w-full max-w-6xl">
        <p style={label}>Space</p>
        <div className="mt-2 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1
              className="leading-[0.95] tracking-tight"
              style={{ fontFamily: brand.fontHeading, fontSize: "clamp(38px,7vw,68px)" }}
            >
              {spaceName}
            </h1>
            <p className="mt-3 text-sm" style={{ ...mono, color: brand.neutralColor }}>
              {accessState === "granted"
                ? `${notes.length} notes  /  ${spaceFolders.length} folders  /  ${spaceMembers.length} members  /  your role ${role}`
                : accessState === "loading"
                  ? "Loading this space…"
                  : "Closed space. Membership held by its owner."}
            </p>
          </div>
          {accessState === "granted" && (
            <Button
              className={"h-12 px-6 text-base font-semibold " + focus}
              style={btnPrimary}
              onClick={openComposer}
            >
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" /> Write a note
            </Button>
          )}
        </div>

        <div className="mt-6 h-[3px] w-full" style={{ backgroundColor: ink }} />

        {/* space switcher */}
        <nav aria-label="Your spaces" className="mt-6">
          <ul className="flex flex-wrap items-center gap-3">
            {spaces
              .filter((s) => !s.linked)
              .map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => openSpace(s.id)}
                    aria-current={s.id === spaceId ? "true" : undefined}
                    className={"h-11 px-4 text-sm " + focus}
                    style={{
                      ...mono,
                      ...hard,
                      backgroundColor: s.id === spaceId ? ink : "transparent",
                      color: s.id === spaceId ? brand.backgroundColor : ink,
                      borderBottomWidth: s.id === spaceId ? 3 : 3,
                      borderBottomColor: s.id === spaceId ? brand.accentColor : ink,
                    }}
                  >
                    {s.name}
                  </button>
                </li>
              ))}
            <li>
              <Button
                className={"h-11 px-4 text-sm " + focus}
                style={btnPlain}
                onClick={() => setCreatingSpace((v) => !v)}
                aria-expanded={creatingSpace}
              >
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" /> New space
              </Button>
            </li>
          </ul>
          {spaces.some((s) => s.linked) && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span style={label}>Opened from a link</span>
              {spaces
                .filter((s) => s.linked)
                .map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => openSpace(s.id)}
                    className={"h-11 px-4 text-sm " + focus}
                    style={{
                      ...mono,
                      ...hard,
                      borderStyle: "dashed",
                      backgroundColor: s.id === spaceId ? ink : "transparent",
                      color: s.id === spaceId ? brand.backgroundColor : brand.neutralColor,
                    }}
                  >
                    {s.name} <span className="ml-2">(no access)</span>
                  </button>
                ))}
            </div>
          )}
        </nav>

        {creatingSpace && (
          <section className="slab mt-6 p-6" style={lift} aria-label="Create a space">
            <h2 className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
              Start a space
            </h2>
            <p className="mt-1 text-sm" style={{ ...mono, color: brand.neutralColor }}>
              You become its owner and the only member until you add people.
            </p>
            <div className="mt-4 max-w-md">
              <DataForm
                fields={[
                  {
                    key: "name",
                    label: "Space name",
                    required: true,
                    placeholder: "Network Planning",
                  },
                ]}
                submitLabel="Create space"
                successMessage="Space created."
                onSubmit={createSpace}
              />
            </div>
            <Button
              className={"mt-4 h-11 px-4 text-sm " + focus}
              style={btnPlain}
              onClick={() => setCreatingSpace(false)}
            >
              Cancel
            </Button>
          </section>
        )}

        {flash && (
          <div
            role="status"
            className="slab mt-6 flex items-center justify-between gap-4 p-4"
            style={{ ...hard, backgroundColor: ink, color: brand.backgroundColor }}
          >
            <span className="flex items-center gap-3 text-sm" style={mono}>
              <CheckCircle
                className="h-4 w-4 shrink-0"
                style={{ color: brand.accentColor }}
                aria-hidden="true"
              />
              {flash}
            </span>
            <button
              type="button"
              aria-label="Dismiss this message"
              onClick={() => setFlash(null)}
              className={"p-2 " + focus}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {accessState === "loading" ? (
          <section className="slab mt-8 p-6 sm:p-10" style={lift} aria-busy="true">
            <p className="text-sm" style={mono}>
              Checking your access to this space…
            </p>
          </section>
        ) : accessState === "denied" ? (
          <section className="slab mt-8 p-6 sm:p-10" style={lift} aria-labelledby="denied">
            <AlertCircle className="h-8 w-8" aria-hidden="true" />
            <h2 id="denied" className="mt-4 text-3xl" style={{ fontFamily: brand.fontHeading }}>
              This space is not open to you
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6" style={mono}>
              {accessMessage} Ask its owner to add you as a member.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                className={"h-11 px-5 text-sm " + focus}
                style={btnPlain}
                onClick={() => navigate("home")}
              >
                Go to home
              </Button>
            </div>
          </section>
        ) : (
          <>
            <div className="mt-8">
              <Tabs
                tabs={[
                  { key: "notes", label: "Notes" },
                  { key: "members", label: "Members" },
                ]}
                active={tab}
                onChange={setTab}
              />
            </div>

            {tab === "notes" ? (
              <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
                <aside className="space-y-8">
                  <section aria-labelledby="folders-h">
                    <h2
                      id="folders-h"
                      className="text-2xl"
                      style={{ fontFamily: brand.fontHeading }}
                    >
                      Folders
                    </h2>
                    <ul className="mt-4 space-y-px">
                      {[
                        { id: "all", name: "All notes" },
                        { id: "top", name: TOP_LEVEL },
                        ...spaceFolders.map((f) => ({ id: f, name: f })),
                      ].map((f) => {
                        const count =
                          f.id === "all"
                            ? notes.length
                            : notes.filter((n) => (f.id === "top" ? !n.folder : n.folder === f.id))
                                .length;
                        const on = folderId === f.id;
                        return (
                          <li key={f.id}>
                            <button
                              type="button"
                              onClick={() => setFolderId(f.id)}
                              aria-pressed={on}
                              className={
                                "flex w-full items-center justify-between gap-3 px-3 py-3 text-left text-sm " +
                                focus
                              }
                              style={{
                                ...mono,
                                borderLeft: `6px solid ${on ? brand.accentColor : "transparent"}`,
                                backgroundColor: on ? "#ffffff" : "transparent",
                                fontWeight: on ? 700 : 400,
                              }}
                            >
                              <span className="truncate">{f.name}</span>
                              <span style={{ color: brand.neutralColor }}>{count}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>

                  <section aria-labelledby="tags-h">
                    <h2 id="tags-h" className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
                      Tags
                    </h2>
                    {allTags.length === 0 ? (
                      <p className="mt-3 text-sm" style={{ ...mono, color: brand.neutralColor }}>
                        No tags in this space yet. Add them when you write a note.
                      </p>
                    ) : (
                      <ul className="mt-4 flex flex-wrap gap-2">
                        {[null, ...allTags].map((t) => (
                          <li key={t || "all"}>
                            <button
                              type="button"
                              onClick={() => setTag(t)}
                              aria-pressed={tag === t}
                              className={"h-10 px-3 text-xs " + focus}
                              style={{
                                ...mono,
                                border: `2px solid ${ink}`,
                                borderRadius: 0,
                                backgroundColor: tag === t ? ink : "transparent",
                                color: tag === t ? brand.backgroundColor : ink,
                              }}
                            >
                              {t ? "#" + t : "All topics"}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </aside>

                <main className="space-y-6">
                  {composing && (
                    <section className="slab p-6" style={lift} aria-labelledby="compose-h">
                      <h2
                        id="compose-h"
                        className="text-2xl"
                        style={{ fontFamily: brand.fontHeading }}
                      >
                        New note in {spaceName}
                      </h2>
                      <p className="mt-1 text-sm" style={{ ...mono, color: brand.neutralColor }}>
                        Headings, bold and lists are kept when the note is saved. Members of this
                        space see it straight away.
                      </p>
                      <form className="mt-5 space-y-5" onSubmit={submitNote}>
                        <div>
                          <Label htmlFor="note-title-input" className="text-sm font-semibold">
                            Note title
                          </Label>
                          <Input
                            id="note-title-input"
                            className={"mt-2 h-11 " + focus}
                            style={{ ...mono, ...hard }}
                            value={noteTitle}
                            onChange={(e) => setNoteTitle(e.target.value)}
                            placeholder="Storm response: 18 Dec briefing"
                          />
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <div>
                            <Label htmlFor="note-folder-select" className="text-sm font-semibold">
                              Folder
                            </Label>
                            <Select
                              id="note-folder-select"
                              className={"mt-2 h-11 " + focus}
                              style={{ ...mono, ...hard }}
                              value={noteFolder}
                              onChange={(e) => setNoteFolder(e.target.value)}
                            >
                              {[TOP_LEVEL, ...spaceFolders].map((n) => (
                                <option key={n} value={n}>
                                  {n}
                                </option>
                              ))}
                            </Select>
                          </div>
                          <div>
                            <Label htmlFor="note-tags-input" className="text-sm font-semibold">
                              Tags, separated by commas
                            </Label>
                            <Input
                              id="note-tags-input"
                              className={"mt-2 h-11 " + focus}
                              style={{ ...mono, ...hard }}
                              value={noteTags}
                              onChange={(e) => setNoteTags(e.target.value)}
                              placeholder="incident, substation"
                            />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="note-content-editor" className="text-sm font-semibold">
                            Note
                          </Label>
                          <div className="mt-2">
                            <RichTextEditor
                              id="note-content-editor"
                              value={noteContent}
                              onChange={setNoteContent}
                              rows={10}
                              placeholder="What happened, what we decided, what happens next."
                            />
                          </div>
                        </div>
                        {noteError && (
                          <p role="alert" className="flex items-start gap-2 text-sm" style={mono}>
                            <AlertCircle className="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                            {noteError}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3">
                          <Button
                            type="submit"
                            className={"h-11 px-5 text-sm font-semibold " + focus}
                            style={btnPrimary}
                            disabled={noteSaving}
                          >
                            {noteSaving ? "Saving…" : "Save note"}
                          </Button>
                          <Button
                            type="button"
                            className={"h-11 px-4 text-sm " + focus}
                            style={btnPlain}
                            onClick={() => setComposing(false)}
                          >
                            Discard draft
                          </Button>
                        </div>
                      </form>
                    </section>
                  )}

                  {moving && (
                    <section
                      className="slab p-6"
                      style={lift}
                      aria-labelledby="move-h"
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setMoving(null);
                      }}
                    >
                      <h2 id="move-h" className="text-xl" style={{ fontFamily: brand.fontHeading }}>
                        Move “{moving.title}”
                      </h2>
                      <div className="mt-4 max-w-sm">
                        <Label htmlFor="move-target" className="text-sm font-semibold">
                          Move to folder
                        </Label>
                        <Select
                          id="move-target"
                          className={"mt-2 h-11 " + focus}
                          style={{ ...mono, ...hard }}
                          value={moveTo}
                          onChange={(e) => setMoveTo(e.target.value)}
                        >
                          {[TOP_LEVEL, ...spaceFolders].map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Button
                          className={"h-11 px-5 text-sm font-semibold " + focus}
                          style={btnPrimary}
                          onClick={() => {
                            const folder = moveTo !== TOP_LEVEL ? moveTo : null;
                            setNotes(notes.map((n) => (n.id === moving.id ? { ...n, folder } : n)));
                            setFlash(
                              "“" + moving.title + "” moved to " + moveTo.toLowerCase() + ".",
                            );
                            setMoving(null);
                          }}
                        >
                          Move note
                        </Button>
                        <Button
                          className={"h-11 px-5 text-sm " + focus}
                          style={btnPlain}
                          onClick={() => setMoving(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </section>
                  )}

                  {confirmNote && (
                    <section
                      className="slab p-6"
                      style={{ ...hard, backgroundColor: ink, color: brand.backgroundColor }}
                      aria-labelledby="del-h"
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setConfirmNote(null);
                      }}
                    >
                      <h2 id="del-h" className="text-xl" style={{ fontFamily: brand.fontHeading }}>
                        Delete “{confirmNote.title}”?
                      </h2>
                      <p className="mt-2 max-w-xl text-sm leading-6" style={mono}>
                        It leaves {spaceName} for every member, with its tags and attachments. This
                        cannot be undone.
                      </p>
                      {deleteNoteError && (
                        <p
                          role="alert"
                          className="mt-3 flex items-start gap-2 text-sm leading-6"
                          style={mono}
                        >
                          <AlertCircle className="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                          {deleteNoteError}
                        </p>
                      )}
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Button
                          autoFocus
                          disabled={deletingNote}
                          className={"h-11 px-5 text-sm font-semibold " + focus}
                          style={{
                            backgroundColor: brand.accentColor,
                            color: ink,
                            border: `3px solid ${brand.backgroundColor}`,
                            borderRadius: 0,
                          }}
                          onClick={deleteNote}
                        >
                          {deletingNote ? "Deleting…" : "Delete note"}
                        </Button>
                        <Button
                          disabled={deletingNote}
                          className={"h-11 px-5 text-sm " + focus}
                          style={{
                            backgroundColor: "transparent",
                            color: brand.backgroundColor,
                            border: `3px solid ${brand.backgroundColor}`,
                            borderRadius: 0,
                          }}
                          onClick={() => {
                            setDeleteNoteError("");
                            setConfirmNote(null);
                          }}
                        >
                          Keep it
                        </Button>
                      </div>
                    </section>
                  )}

                  <section aria-labelledby="notes-h">
                    <div className="flex items-baseline justify-between gap-4">
                      <h2
                        id="notes-h"
                        className="text-2xl"
                        style={{ fontFamily: brand.fontHeading }}
                      >
                        {folderId === "all"
                          ? "All notes"
                          : folderId === "top"
                            ? TOP_LEVEL
                            : folderId}
                      </h2>
                      <p className="text-sm" style={{ ...mono, color: brand.neutralColor }}>
                        {visible.length} shown{tag ? " · tagged #" + tag : ""}
                      </p>
                    </div>
                    <div className="mt-4 p-4 sm:p-5" style={lift}>
                      {notesState === "loading" ? (
                        <DataList items={[]} state="loading" />
                      ) : notesState === "error" ? (
                        <Empty
                          title="Could not load the notes of this space"
                          description="Something went wrong reaching the server. Try again."
                          action={
                            <Button
                              className={"h-11 px-5 text-sm " + focus}
                              style={btnPlain}
                              onClick={() => openSpace(spaceId)}
                            >
                              Try again
                            </Button>
                          }
                        />
                      ) : notes.length === 0 ? (
                        <Empty
                          title={"Nothing written in " + spaceName + " yet"}
                          description={
                            "Notes here stay inside this space, readable only by its " +
                            spaceMembers.length +
                            " member" +
                            (spaceMembers.length === 1 ? "" : "s") +
                            ". Start with the first one."
                          }
                          action={
                            <Button
                              className={"h-11 px-5 text-sm font-semibold " + focus}
                              style={btnPrimary}
                              onClick={openComposer}
                            >
                              Write the first note
                            </Button>
                          }
                        />
                      ) : visible.length === 0 ? (
                        <Empty
                          title="No notes match this view"
                          description={
                            "Nothing in " +
                            (folderId === "all" ? "this space" : folderId) +
                            (tag ? " carries the tag #" + tag : "") +
                            " right now."
                          }
                          action={
                            <Button
                              className={"h-11 px-5 text-sm " + focus}
                              style={btnPlain}
                              onClick={() => {
                                setFolderId("all");
                                setTag(null);
                              }}
                            >
                              Show all notes
                            </Button>
                          }
                        />
                      ) : (
                        <DataList
                          items={noteItems}
                          searchable
                          actions={[
                            { key: "move", label: "Move" },
                            { key: "delete", label: "Delete" },
                          ]}
                          onAction={(key, item) => {
                            const note = notes.find((n) => n.id === item.id);
                            if (key === "move") {
                              setMoveTo(note.folder || TOP_LEVEL);
                              setMoving(note);
                              setConfirmNote(null);
                            } else {
                              setDeleteNoteError("");
                              setConfirmNote(note);
                              setMoving(null);
                            }
                          }}
                          onItemClick={() => navigate("note")}
                          emptyText="No note in this folder matches your search."
                        />
                      )}
                    </div>
                  </section>
                </main>
              </div>
            ) : (
              <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
                <section aria-labelledby="members-h">
                  <h2 id="members-h" className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
                    Who can open {spaceName}
                  </h2>
                  <p className="mt-2 text-sm" style={{ ...mono, color: brand.neutralColor }}>
                    Everyone listed here can read and edit the notes in this space. Nobody else can.
                  </p>
                  <div className="mt-4 p-4 sm:p-5" style={lift}>
                    <DataList
                      items={spaceMembers.map((m) => ({
                        id: m.id,
                        title: m.display_name,
                        subtitle: m.email,
                        meta: "Member since " + m.created_at,
                        badge: m.space_role,
                      }))}
                      actions={isOwner ? [{ key: "remove", label: "Remove" }] : []}
                      onAction={(key, item) =>
                        setConfirmMember(spaceMembers.find((m) => m.id === item.id))
                      }
                      emptyText="This space has no members yet."
                    />
                  </div>
                  {confirmMember && (
                    <div
                      className="slab mt-4 p-6"
                      style={{ ...hard, backgroundColor: ink, color: brand.backgroundColor }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setConfirmMember(null);
                      }}
                    >
                      <h3 className="text-xl" style={{ fontFamily: brand.fontHeading }}>
                        Remove {confirmMember.display_name}?
                      </h3>
                      <p className="mt-2 text-sm leading-6" style={mono}>
                        {spaceName} disappears from their space list and they lose access to every
                        note and attachment in it.
                      </p>
                      {removeError && (
                        <p
                          role="alert"
                          className="mt-3 flex items-start gap-2 text-sm leading-6"
                          style={mono}
                        >
                          <AlertCircle className="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                          {removeError}
                        </p>
                      )}
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Button
                          autoFocus
                          className={"h-11 px-5 text-sm font-semibold " + focus}
                          style={{
                            backgroundColor: brand.accentColor,
                            color: ink,
                            border: `3px solid ${brand.backgroundColor}`,
                            borderRadius: 0,
                          }}
                          onClick={removeMember}
                        >
                          Remove member
                        </Button>
                        <Button
                          className={"h-11 px-5 text-sm " + focus}
                          style={{
                            backgroundColor: "transparent",
                            color: brand.backgroundColor,
                            border: `3px solid ${brand.backgroundColor}`,
                            borderRadius: 0,
                          }}
                          onClick={() => {
                            setRemoveError("");
                            setConfirmMember(null);
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </section>

                <aside>
                  {isOwner ? (
                    <section className="p-6" style={lift} aria-labelledby="add-h">
                      <h2 id="add-h" className="text-2xl" style={{ fontFamily: brand.fontHeading }}>
                        Add a member
                      </h2>
                      <p className="mt-1 text-sm" style={{ ...mono, color: brand.neutralColor }}>
                        Use the person's user ID. They see the space the next time they sign in.
                      </p>
                      {memberError && (
                        <p
                          role="alert"
                          className="mt-3 flex items-start gap-2 text-sm"
                          style={mono}
                        >
                          <AlertCircle className="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                          {memberError}
                        </p>
                      )}
                      <div className="mt-4">
                        <DataForm
                          fields={[
                            {
                              key: "user_id",
                              label: "User ID",
                              required: true,
                              placeholder: "usr_f82a61",
                            },
                          ]}
                          submitLabel="Add to space"
                          onSubmit={addMember}
                        />
                      </div>
                    </section>
                  ) : (
                    <section
                      className="p-6"
                      style={{ ...hard, backgroundColor: "#ffffff" }}
                      aria-labelledby="noperm-h"
                    >
                      <Users className="h-6 w-6" aria-hidden="true" />
                      <h2
                        id="noperm-h"
                        className="mt-3 text-2xl"
                        style={{ fontFamily: brand.fontHeading }}
                      >
                        You can read, not invite
                      </h2>
                      <p className="mt-2 text-sm leading-6" style={mono}>
                        You are a member of {spaceName}, so membership changes sit with its owner.
                        Ask them to add or remove someone. Role changes across the whole application
                        are handled by an administrator.
                      </p>
                      <Button
                        className={"mt-5 h-11 px-4 text-sm " + focus}
                        style={btnPlain}
                        onClick={() => navigate("admin")}
                      >
                        Open the admin console
                      </Button>
                    </section>
                  )}
                </aside>
              </div>
            )}
          </>
        )}

        <div className="mt-12 h-[3px] w-full" style={{ backgroundColor: ink }} />
        <p
          className="mt-4 flex items-center gap-2 text-xs"
          style={{ ...mono, color: brand.neutralColor }}
        >
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Synced 14 Dec 2026, 09:42. Editing needs a connection; this version keeps no offline copy.
        </p>
      </div>
    </div>
  );
}
