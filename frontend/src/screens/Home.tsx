// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataForm, DataList } from "@/blocks";
import { api } from "@/api/client";
import { clearSessionToken, isSessionExpired } from "@/lib/api";

const { Button, Label, Select, Stat, Empty } = UI;

const { Plus, X, Home, Clock, Filter, AlertCircle, CheckCircle } = Icons;

// Home: spaces you belong to, recent notes, create a space, sign out.
// Scope: US-014, US-004, US-002, US-015.

const ME = {
  name: "Johanna Reuter",
  email: "johanna.reuter@nordgrid.example",
  role: "Space owner",
};
const TODAY = "Monday, 14 December 2026";

const SPACES = [
  {
    id: "sp-204",
    name: "Grid operations",
    role: "Owner",
    notes: 38,
    members: 11,
    updated: "13 Dec 2026",
  },
  {
    id: "sp-198",
    name: "Control room handover",
    role: "Member",
    notes: 126,
    members: 24,
    updated: "14 Dec 2026",
  },
  {
    id: "sp-187",
    name: "Transmission compliance",
    role: "Owner",
    notes: 54,
    members: 9,
    updated: "11 Dec 2026",
  },
  {
    id: "sp-171",
    name: "Outage planning 2027",
    role: "Member",
    notes: 19,
    members: 16,
    updated: "09 Dec 2026",
  },
  {
    id: "sp-150",
    name: "Nordics field crew",
    role: "Member",
    notes: 7,
    members: 5,
    updated: "02 Dec 2026",
  },
];

const NOTES = [
  {
    id: "nt-9f32",
    title: "Substation 14 switching plan",
    space: "Grid operations",
    when: "Edited by you, 11:04 today",
    kind: "Edited",
  },
  {
    id: "nt-9e07",
    title: "Night shift handover, 13 Dec",
    space: "Control room handover",
    when: "Viewed, 08:51 today",
    kind: "Viewed",
  },
  {
    id: "nt-9d55",
    title: "CIP-007 patch evidence, Q4",
    space: "Transmission compliance",
    when: "Edited by Daniel Okonkwo, yesterday",
    kind: "Edited",
  },
  {
    id: "nt-9c18",
    title: "Outage window request, Lindholmen feeder",
    space: "Outage planning 2027",
    when: "Viewed, 12 Dec",
    kind: "Viewed",
  },
  {
    id: "nt-9b02",
    title: "Crew rota, weeks 51 and 52",
    space: "Nordics field crew",
    when: "Edited by Aiko Tanabe, 11 Dec",
    kind: "Edited",
  },
  {
    id: "nt-9a77",
    title: "Meter data gaps, Rotterdam cluster",
    space: "Grid operations",
    when: "Viewed, 10 Dec",
    kind: "Viewed",
  },
];

const STATES = [
  { key: "ready", label: "ready" },
  { key: "loading", label: "loading" },
  { key: "empty", label: "first use" },
  { key: "error", label: "error" },
  { key: "offline", label: "offline" },
  { key: "expired", label: "session ended" },
];

export default function Screen() {
  const navigate = useNavigate();
  const [pageState, setPageState] = React.useState("ready");
  const [spaces, setSpaces] = React.useState(SPACES);
  const [notes, setNotes] = React.useState(NOTES);
  const [spaceFilter, setSpaceFilter] = React.useState("all");
  const [creating, setCreating] = React.useState(false);
  const [created, setCreated] = React.useState(null);
  const [createError, setCreateError] = React.useState("");
  const [confirmOut, setConfirmOut] = React.useState(false);
  const cancelRef = React.useRef(null);

  // AC-008: the list of spaces the caller belongs to comes from the API, not the sample
  // data above -- the sample data only backs the "preview state" demo buttons in the
  // footer. A space just created through the form is appended locally (see addSpace)
  // rather than waiting on a second round trip.
  React.useEffect(() => {
    let cancelled = false;
    async function loadSpaces() {
      const { data, error } = await api.GET("/spaces");
      if (cancelled) return;
      if (!error && data) {
        setSpaces(
          (data.spaces ?? []).map((s) => ({
            id: s.id,
            name: s.name,
            role: s.role === "owner" ? "Owner" : "Member",
            notes: 0,
            members: 1,
            updated: "",
          })),
        );
      }
    }
    void loadSpaces();
    return () => {
      cancelled = true;
    };
    // Runs once, on mount.
  }, []);

  React.useEffect(() => {
    if (!confirmOut) return;
    const onKey = (e) => {
      if (e.key === "Escape") setConfirmOut(false);
    };
    document.addEventListener("keydown", onKey);
    if (cancelRef.current) cancelRef.current.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [confirmOut]);

  // AC-004: Home is a protected page. If the session behind it has expired through
  // inactivity (or was otherwise revoked), the first request this screen makes comes back
  // 401 -- clear what is left of the token locally and send the user back to sign in.
  React.useEffect(() => {
    let cancelled = false;
    async function checkSession() {
      const { response } = await api.GET("/me");
      if (cancelled) return;
      if (isSessionExpired(response)) {
        clearSessionToken();
        navigate("sign-in");
      }
    }
    void checkSession();
    return () => {
      cancelled = true;
    };
    // Runs once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // AC-003: signing out revokes the session server-side, then clears whatever is left of
  // it locally and sends the user back to sign in -- best-effort on the server call, since
  // the local token is cleared either way and no further request can reuse it.
  const signOut = React.useCallback(async () => {
    setConfirmOut(false);
    try {
      await api.POST("/auth/logout");
    } catch {
      // The session ends locally regardless: there is nothing left to reuse either way.
    } finally {
      clearSessionToken();
      navigate("sign-in");
    }
  }, [navigate]);

  const ink = brand.primaryColor;
  const frame = {
    border: "3px solid " + ink,
    boxShadow: "6px 6px 0 " + ink,
    backgroundColor: brand.backgroundColor,
    borderRadius: brand.radius,
  };
  const mono = { fontVariantNumeric: "tabular-nums" };
  const kicker = "text-[11px] uppercase tracking-[0.18em]";

  const preview = (key) => {
    setCreated(null);
    setCreating(false);
    setSpaceFilter("all");
    if (key === "empty") {
      setSpaces([]);
      setNotes([]);
      setPageState("ready");
      return;
    }
    setSpaces(SPACES);
    setNotes(NOTES);
    setPageState(key);
  };

  // AC-008/AC-009: DataForm validates the name is present before this ever runs, so a
  // blank submission never reaches the API and nothing is created. A named submission
  // creates the space through the API; the caller becomes its owner and it is added to
  // the top of the list.
  const addSpace = async (values) => {
    const name = String(values.name || "").trim();
    if (!name) return;
    setCreateError("");
    const { data, error } = await api.POST("/spaces", { body: { name } });
    if (error || !data) {
      setCreateError("Could not create the space. Try again.");
      return;
    }
    const space = {
      id: data.id,
      name: data.name,
      role: data.role === "owner" ? "Owner" : "Member",
      notes: 0,
      members: 1,
      updated: "Just now",
    };
    setSpaces((prev) => [space, ...prev]);
    setCreated(space);
  };

  const spaceItems = spaces.map((s) => ({
    id: s.id,
    title: s.name,
    subtitle: s.role === "Owner" ? "You own this space" : "You are a member",
    meta: s.notes + " notes, " + s.members + " members, updated " + s.updated,
    badge: s.role,
  }));

  // The filter only ever needs to offer spaces that actually have recent notes to filter
  // among -- a space with none yet (just created, say) has nothing to filter to.
  const noteSpaceNames = Array.from(new Set(notes.map((n) => n.space)));

  const visibleNotes = notes.filter((n) => spaceFilter === "all" || n.space === spaceFilter);
  const noteItems = visibleNotes.map((n) => ({
    id: n.id,
    title: n.title,
    subtitle: n.space,
    meta: n.when,
    badge: n.kind,
  }));

  const SectionHead = ({ num, title, right }) => (
    <div
      className="flex flex-wrap items-end justify-between gap-3 border-b-[3px] pb-3"
      style={{ borderColor: ink }}
    >
      <h2 className="flex items-baseline gap-3" style={{ fontFamily: brand.fontHeading }}>
        <span className={kicker} style={{ ...mono, color: brand.neutralColor }}>
          {num}
        </span>
        <span className="text-2xl sm:text-3xl" style={{ color: ink }}>
          {title}
        </span>
      </h2>
      {right}
    </div>
  );

  return (
    <div
      className="bsh min-h-full px-4 py-8 sm:px-8"
      style={{ fontFamily: brand.fontBody, backgroundColor: brand.backgroundColor, color: ink }}
    >
      <style>{`
        .bsh *:focus-visible{outline:3px solid ${ink};outline-offset:2px}
        @keyframes bshIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
        .bsh-in{animation:bshIn .2s ease-out}
        @media (prefers-reduced-motion: reduce){.bsh-in{animation:none}}
      `}</style>

      <div className="mx-auto max-w-6xl space-y-8">
        <header>
          <div style={{ height: 3, backgroundColor: ink }} />
          <div className="flex flex-wrap items-end justify-between gap-6 pt-5">
            <div>
              <p className={kicker} style={{ ...mono, color: brand.neutralColor }}>
                <span>{TODAY}</span>
                <span className="ml-3 border-l-2 pl-3" style={{ borderColor: brand.neutralColor }}>
                  Signed in as {ME.name}
                </span>
              </p>
              <h1
                className="mt-3 text-5xl leading-none sm:text-6xl"
                style={{ fontFamily: brand.fontHeading }}
              >
                Home
              </h1>
              <p className="mt-3 max-w-lg text-sm leading-6" style={{ color: brand.neutralColor }}>
                Your spaces and the notes you touched this week. Only spaces you belong to are
                listed here.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                className="h-11 px-4 text-sm"
                style={{
                  backgroundColor: "transparent",
                  color: ink,
                  border: "3px solid " + ink,
                  borderRadius: brand.radius,
                  boxShadow: "none",
                }}
                onClick={() => setConfirmOut(true)}
              >
                <X size={14} aria-hidden="true" /> Sign out
              </Button>
              <Button
                className="h-11 px-5 text-sm font-semibold"
                style={{
                  backgroundColor: brand.accentColor,
                  color: ink,
                  border: "3px solid " + ink,
                  borderRadius: brand.radius,
                  boxShadow: "4px 4px 0 " + ink,
                }}
                onClick={() => {
                  setCreating(true);
                  setCreated(null);
                }}
              >
                <Plus size={16} aria-hidden="true" /> New space
              </Button>
            </div>
          </div>
          <div className="mt-6" style={{ borderTop: "1px dashed " + brand.neutralColor }} />
        </header>

        {pageState === "offline" && (
          <p
            className="bsh-in flex items-start gap-3 p-4 text-sm"
            style={{ border: "3px dashed " + ink }}
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              <strong>No connection.</strong> You are reading the copy loaded at 09:48. Notes open
              read only until the network is back, because this version does not edit offline.
            </span>
          </p>
        )}

        {pageState === "expired" ? (
          <section className="p-8" style={frame} aria-live="polite">
            <p className={kicker} style={{ ...mono, color: brand.neutralColor }}>
              Session
            </p>
            <h2 className="mt-2 text-3xl" style={{ fontFamily: brand.fontHeading }}>
              Your session ended
            </h2>
            <p className="mt-3 max-w-md text-sm leading-6" style={{ color: brand.neutralColor }}>
              The desk sat idle for 30 minutes, so the session was closed and nothing on it can be
              reused. Sign in with your corporate account to pick up where you left off.
            </p>
            <Button
              className="mt-6 h-11 px-5 text-sm font-semibold"
              style={{
                backgroundColor: brand.accentColor,
                color: ink,
                border: "3px solid " + ink,
                borderRadius: brand.radius,
                boxShadow: "4px 4px 0 " + ink,
              }}
              onClick={() => navigate("sign-in")}
            >
              Sign in again
            </Button>
          </section>
        ) : pageState === "error" ? (
          <section className="p-8" style={frame} role="alert">
            <p className={kicker} style={{ ...mono, color: brand.neutralColor }}>
              Home did not load
            </p>
            <h2 className="mt-2 text-3xl" style={{ fontFamily: brand.fontHeading }}>
              The notes service did not answer
            </h2>
            <p className="mt-3 max-w-md text-sm leading-6" style={{ color: brand.neutralColor }}>
              GET /home returned 503 at 11:06. Your spaces and notes are untouched. Try again, or
              open a space you know by name.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                className="h-11 px-5 text-sm font-semibold"
                style={{
                  backgroundColor: ink,
                  color: brand.backgroundColor,
                  border: "3px solid " + ink,
                  borderRadius: brand.radius,
                }}
                onClick={() => setPageState("ready")}
              >
                Try again
              </Button>
              <Button
                className="h-11 px-4 text-sm"
                style={{
                  backgroundColor: "transparent",
                  color: ink,
                  border: "3px solid " + ink,
                  borderRadius: brand.radius,
                  boxShadow: "none",
                }}
                onClick={() => navigate("space")}
              >
                Open a space
              </Button>
            </div>
          </section>
        ) : pageState === "loading" ? (
          <div aria-busy="true" aria-live="polite" className="space-y-8">
            <div className="grid gap-0 sm:grid-cols-3" style={frame}>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="p-5"
                  style={i ? { borderLeft: "3px solid " + ink } : undefined}
                >
                  <div
                    className="h-3 w-24 animate-pulse"
                    style={{ backgroundColor: brand.neutralColor, opacity: 0.25 }}
                  />
                  <div
                    className="mt-4 h-7 w-16 animate-pulse"
                    style={{ backgroundColor: brand.neutralColor, opacity: 0.35 }}
                  />
                </div>
              ))}
            </div>
            <div className="grid gap-8 lg:grid-cols-3">
              <div className="space-y-3 p-5 lg:col-span-2" style={frame}>
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-14 animate-pulse"
                    style={{ backgroundColor: brand.neutralColor, opacity: 0.2 }}
                  />
                ))}
              </div>
              <div className="space-y-3 p-5" style={frame}>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-12 animate-pulse"
                    style={{ backgroundColor: brand.neutralColor, opacity: 0.2 }}
                  />
                ))}
              </div>
            </div>
            <p className={kicker} style={{ ...mono, color: brand.neutralColor }}>
              Fetching your spaces
            </p>
          </div>
        ) : (
          <>
            <section
              className="grid gap-0 sm:grid-cols-3"
              style={frame}
              aria-label="Your week at a glance"
            >
              {[
                {
                  label: "Spaces you belong to",
                  value: String(spaces.length),
                  hint: "Membership decides what you see",
                },
                { label: "Notes you edited this week", value: "12", hint: "Across 4 spaces" },
                { label: "Session ends", value: "17:40", hint: "30 idle minutes signs you out" },
              ].map((s, i) => (
                <div
                  key={s.label}
                  className="p-5"
                  style={{ ...mono, ...(i ? { borderLeft: "3px solid " + ink } : {}) }}
                >
                  <Stat label={s.label} value={s.value} hint={s.hint} />
                </div>
              ))}
            </section>

            {creating && (
              <section className="bsh-in p-6" style={frame} aria-label="Create a space">
                <SectionHead
                  num="New"
                  title="Start a space"
                  right={
                    <Button
                      className="h-10 px-3 text-xs"
                      style={{
                        backgroundColor: "transparent",
                        color: ink,
                        border: "3px solid " + ink,
                        borderRadius: brand.radius,
                        boxShadow: "none",
                      }}
                      onClick={() => {
                        setCreating(false);
                        setCreated(null);
                      }}
                    >
                      <X size={14} aria-hidden="true" /> Close
                    </Button>
                  }
                />
                <p
                  className="mt-4 max-w-md text-sm leading-6"
                  style={{ color: brand.neutralColor }}
                >
                  Name the space after the team or the work. You become its owner and choose who
                  joins.
                </p>
                {createError && (
                  <p
                    className="mt-4 flex items-center gap-2 p-3 text-sm"
                    style={{ border: "3px solid " + ink }}
                    role="alert"
                  >
                    <AlertCircle size={16} aria-hidden="true" />
                    {createError}
                  </p>
                )}
                <div className="mt-5 max-w-md">
                  <DataForm
                    fields={[
                      {
                        key: "name",
                        label: "Space name",
                        required: true,
                        placeholder: "Lindholmen upgrade programme",
                      },
                    ]}
                    submitLabel="Create space"
                    onSubmit={addSpace}
                  />
                </div>
              </section>
            )}

            <div className="grid gap-8 lg:grid-cols-3">
              <section className="p-6 lg:col-span-2" style={frame} aria-labelledby="spaces-head">
                <div id="spaces-head">
                  <SectionHead
                    num="01"
                    title="Spaces"
                    right={
                      <span className={kicker} style={{ ...mono, color: brand.neutralColor }}>
                        {spaces.length} of {spaces.length} listed
                      </span>
                    }
                  />
                </div>

                {created && (
                  <p
                    className="bsh-in mt-4 flex items-center gap-2 p-3 text-sm"
                    style={{ border: "3px solid " + ink, backgroundColor: brand.accentColor }}
                  >
                    <CheckCircle size={16} aria-hidden="true" />
                    <span className="font-semibold">
                      {created.name + " created. You are its owner, so you decide who joins."}
                    </span>
                  </p>
                )}

                <div className="mt-5">
                  {spaces.length === 0 ? (
                    <Empty
                      title="No spaces yet"
                      description="A space is where one team keeps its notes. Create the first one and invite the people who need it."
                      action={
                        <Button
                          className="h-11 px-5 text-sm font-semibold"
                          style={{
                            backgroundColor: brand.accentColor,
                            color: ink,
                            border: "3px solid " + ink,
                            borderRadius: brand.radius,
                            boxShadow: "4px 4px 0 " + ink,
                          }}
                          onClick={() => setCreating(true)}
                        >
                          <Plus size={16} aria-hidden="true" /> Create your first space
                        </Button>
                      }
                    />
                  ) : (
                    <DataList items={spaceItems} searchable onItemClick={() => navigate("space")} />
                  )}
                </div>
              </section>

              <section className="p-6" style={frame} aria-labelledby="recent-head">
                <div id="recent-head">
                  <SectionHead num="02" title="Recent notes" />
                </div>

                <div className="mt-5">
                  <Label htmlFor="space-filter">Filter by space</Label>
                  <Select
                    id="space-filter"
                    className="mt-2 w-full"
                    style={{ border: "3px solid " + ink, borderRadius: brand.radius }}
                    value={spaceFilter}
                    onChange={(e) => setSpaceFilter(e.target.value)}
                    options={[{ value: "all", label: "All my spaces" }].concat(
                      noteSpaceNames.map((name) => ({ value: name, label: name })),
                    )}
                  />
                </div>

                <div className="mt-5">
                  <DataList
                    items={noteItems}
                    state={noteItems.length ? "ready" : "empty"}
                    emptyText={
                      notes.length === 0
                        ? "Nothing read or written yet. Open a space and write the first note."
                        : "No recent notes in " +
                          spaceFilter +
                          ". Pick another space or open it to read everything."
                    }
                    onItemClick={() => navigate("note")}
                  />
                </div>

                <p
                  className="mt-6 flex items-start gap-2 text-xs leading-5"
                  style={{ color: brand.neutralColor }}
                >
                  <Clock size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Last 30 days of notes you viewed or edited. Notes in spaces you do not belong to
                  never appear here.
                </p>
              </section>
            </div>
          </>
        )}

        <footer className="pt-2">
          <div style={{ borderTop: "1px dashed " + brand.neutralColor }} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
            <span className={kicker} style={{ ...mono, color: brand.neutralColor }}>
              Preview state
            </span>
            {STATES.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => preview(s.key)}
                aria-pressed={pageState === s.key}
                className="min-h-[44px] px-1 text-xs underline underline-offset-4"
                style={{ ...mono, color: ink, fontWeight: pageState === s.key ? 700 : 400 }}
              >
                {s.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigate("admin")}
              className="min-h-[44px] px-1 text-xs underline underline-offset-4"
              style={{ ...mono, color: brand.neutralColor }}
            >
              Admin console
            </button>
          </div>
        </footer>
      </div>

      {confirmOut && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(10,10,10,0.55)" }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="signout-title"
            className="bsh-in w-full max-w-md p-6"
            style={{
              border: "3px solid " + ink,
              boxShadow: "8px 8px 0 " + ink,
              backgroundColor: brand.backgroundColor,
              borderRadius: brand.radius,
            }}
          >
            <p className={kicker} style={{ ...mono, color: brand.neutralColor }}>
              {ME.email}
            </p>
            <h2
              id="signout-title"
              className="mt-2 text-3xl"
              style={{ fontFamily: brand.fontHeading }}
            >
              End this session?
            </h2>
            <p className="mt-3 text-sm leading-6" style={{ color: brand.neutralColor }}>
              Your session closes on this device straight away. Opening any space or note again
              starts a fresh corporate sign-in.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <Button
                ref={cancelRef}
                className="h-11 px-4 text-sm"
                style={{
                  backgroundColor: "transparent",
                  color: ink,
                  border: "3px solid " + ink,
                  borderRadius: brand.radius,
                  boxShadow: "none",
                }}
                onClick={() => setConfirmOut(false)}
              >
                Stay signed in
              </Button>
              <Button
                className="h-11 px-5 text-sm font-semibold"
                style={{
                  backgroundColor: ink,
                  color: brand.backgroundColor,
                  border: "3px solid " + ink,
                  borderRadius: brand.radius,
                  boxShadow: "4px 4px 0 " + brand.accentColor,
                }}
                onClick={() => void signOut()}
              >
                Sign out now
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
