// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";

const {
  Button,
  Input,
  Label,
  Select,
  Badge,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Avatar,
  Tabs,
  Stat,
  Empty,
} = UI;

const { Check } = Icons;

const ROLES = [
  { value: "admin", label: "Admin", note: "Manages people, roles and the security posture" },
  { value: "space_owner", label: "Space owner", note: "Owns spaces and controls their membership" },
  { value: "member", label: "Member", note: "Reads and edits notes in spaces they belong to" },
];

const CURRENT_USER_ID = "u-1";

const PEOPLE = [
  {
    id: "u-1",
    display_name: "Ingrid Halvorsen",
    email: "ingrid.halvorsen@nordkraft.example",
    role: "admin",
    is_active: true,
    last_seen: "Today, 09:14",
  },
  {
    id: "u-2",
    display_name: "Tomás Ferreira",
    email: "tomas.ferreira@nordkraft.example",
    role: "admin",
    is_active: true,
    last_seen: "Today, 08:02",
  },
  {
    id: "u-3",
    display_name: "Aisha Rahman",
    email: "aisha.rahman@nordkraft.example",
    role: "space_owner",
    is_active: true,
    last_seen: "Yesterday, 17:48",
  },
  {
    id: "u-4",
    display_name: "Dawid Lewandowski",
    email: "dawid.lewandowski@nordkraft.example",
    role: "space_owner",
    is_active: true,
    last_seen: "11 Dec 2026, 14:20",
  },
  {
    id: "u-5",
    display_name: "Mei-Ling Chen",
    email: "meiling.chen@nordkraft.example",
    role: "member",
    is_active: true,
    last_seen: "Today, 07:31",
  },
  {
    id: "u-6",
    display_name: "Olu Adebayo",
    email: "olu.adebayo@nordkraft.example",
    role: "member",
    is_active: true,
    last_seen: "Not yet",
  },
  {
    id: "u-7",
    display_name: "Hannah Brauer",
    email: "hannah.brauer@nordkraft.example",
    role: "member",
    is_active: false,
    last_seen: "02 Oct 2026, 11:05",
  },
  {
    id: "u-8",
    display_name: "Rafael Santos",
    email: "rafael.santos@nordkraft.example",
    role: "space_owner",
    is_active: false,
    last_seen: "28 Nov 2026, 16:39",
  },
];

const POSTURE = [
  {
    id: "transit",
    area: "Browser and API traffic",
    detail: "TLS 1.3 only. HSTS preloaded, older ciphers refused.",
    status: "Encrypted in transit",
    checked: "14 Dec 2026, 06:40 UTC",
    ok: true,
  },
  {
    id: "notes",
    area: "Notes, folders and tags",
    detail: "AES-256 on the database volume and on every nightly backup.",
    status: "Encrypted at rest",
    checked: "14 Dec 2026, 06:40 UTC",
    ok: true,
  },
  {
    id: "files",
    area: "Attachments in object storage",
    detail: "Bucket-level SSE-KMS. Keys stay in the organisation's account.",
    status: "Encrypted at rest",
    checked: "14 Dec 2026, 06:40 UTC",
    ok: true,
  },
  {
    id: "people",
    area: "Personal data in the directory",
    detail: "Email and display name encrypted at rest. No passwords are stored here.",
    status: "Encrypted at rest",
    checked: "13 Dec 2026, 22:10 UTC",
    ok: true,
  },
  {
    id: "sessions",
    area: "Sessions",
    detail: "Ends after 8 hours, or 30 minutes idle. Sign-out revokes immediately.",
    status: "Enforced",
    checked: "14 Dec 2026, 06:40 UTC",
    ok: true,
  },
  {
    id: "keys",
    area: "Storage key rotation",
    detail: "Last rotated 09 Jul 2026. Next rotation due 09 Jan 2027.",
    status: "Review due",
    checked: "14 Dec 2026, 06:40 UTC",
    ok: false,
  },
];

export default function Screen() {
  const navigate = useNavigate();
  const INK = brand.primaryColor;
  const PAPER = brand.backgroundColor;
  const ACCENT = brand.accentColor;
  const MUTED = brand.neutralColor;
  const HAIR = "rgba(10,10,10,0.16)";

  const box = {
    border: "3px solid " + INK,
    boxShadow: "6px 6px 0 " + INK,
    backgroundColor: PAPER,
    borderRadius: 0,
  };
  const monoLabel = "text-[12px] uppercase tracking-[0.18em]";

  const [tab, setTab] = React.useState("people");
  const [people, setPeople] = React.useState(PEOPLE);
  const [query, setQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [draft, setDraft] = React.useState({});
  const [pending, setPending] = React.useState(null);
  const [savingId, setSavingId] = React.useState(null);
  const [rowError, setRowError] = React.useState(null);
  const [flash, setFlash] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [memberPreview, setMemberPreview] = React.useState(false);

  const timer = React.useRef(null);
  const confirmRef = React.useRef(null);

  React.useEffect(() => () => clearTimeout(timer.current), []);
  React.useEffect(() => {
    if (pending && confirmRef.current) confirmRef.current.focus();
  }, [pending]);
  React.useEffect(() => {
    if (!pending) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setPending(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);

  const labelFor = (v) => (ROLES.find((r) => r.value === v) || {}).label || v;
  const admins = people.filter((p) => p.role === "admin" && p.is_active);

  const visible = people.filter((p) => {
    const q = query.trim().toLowerCase();
    const hit = !q || p.display_name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q);
    return hit && (roleFilter === "all" || p.role === roleFilter);
  });

  const askRole = (person, next) => {
    setDraft({ ...draft, [person.id]: next });
    setFlash("");
    if (next === person.role) {
      setRowError(null);
      return;
    }
    if (person.role === "admin" && next !== "admin" && admins.length <= 1) {
      setRowError({
        id: person.id,
        message:
          labelFor(person.role) +
          " cannot be removed: " +
          person.display_name +
          " is the last active admin. Give the admin role to someone else first.",
      });
      return;
    }
    setRowError(null);
    setPending({ kind: "role", person, next });
  };

  // Wording for the permission-denied and other failures the admin endpoints may
  // return (AC-006: a member holding no admin rights is refused and told so).
  const messageFor = (status) => {
    if (status === 403) return "You do not have permission to perform this action.";
    if (status === 404) return "User not found.";
    if (status === 422) return "role must be one of admin, space_owner, or member.";
    return "Something went wrong saving that change. Try again.";
  };

  const clearDraftFor = (id) =>
    setDraft((d) => {
      const n = { ...d };
      delete n[id];
      return n;
    });

  const apply = async () => {
    const p = pending;
    setPending(null);
    setRowError(null);
    setFlash("");
    setSavingId(p.person.id);

    if (p.kind === "role") {
      const { data, error, response } = await api.PUT("/admin/users/{id}/role", {
        params: { path: { id: p.person.id } },
        body: { role: p.next },
      });
      setSavingId(null);
      if (error || !data) {
        setRowError({ id: p.person.id, message: messageFor(response?.status) });
        clearDraftFor(p.person.id);
        return;
      }
      setPeople((list) => list.map((x) => (x.id === p.person.id ? { ...x, role: data.role } : x)));
      clearDraftFor(p.person.id);
      setFlash(
        p.person.display_name +
          " is now " +
          (data.role === "admin" ? "an admin" : "a " + labelFor(data.role).toLowerCase()) +
          ". The new role applies on their next action or sign-in.",
      );
      return;
    }

    if (p.kind === "deactivate") {
      const { error, response } = await api.POST("/admin/users/{id}/deactivate", {
        params: { path: { id: p.person.id } },
      });
      setSavingId(null);
      if (error) {
        setRowError({ id: p.person.id, message: messageFor(response?.status) });
        return;
      }
      setPeople((list) => list.map((x) => (x.id === p.person.id ? { ...x, is_active: false } : x)));
      setFlash(
        p.person.display_name +
          " was deactivated. Their sessions have ended and they can no longer open any space.",
      );
      return;
    }

    // Reactivation has no endpoint in this story: reflected here only, not saved.
    setSavingId(null);
    setPeople((list) => list.map((x) => (x.id === p.person.id ? { ...x, is_active: true } : x)));
    setFlash(p.person.display_name + " can sign in again through corporate SSO.");
  };

  const reload = () => {
    setFlash("");
    setLoading(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLoading(false), 900);
  };

  const css = `
.bs-f:focus-visible{outline:3px solid ${INK};outline-offset:2px}
@keyframes bs-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.bs-in{animation:bs-in .18s ease-out}
@keyframes bs-pulse{0%,100%{opacity:.35}50%{opacity:.12}}
.bs-sk{animation:bs-pulse 1.1s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.bs-in,.bs-sk{animation:none}}`;

  const statusWord = (p) =>
    p.is_active
      ? { word: "Active", Icon: Icons.CheckCircle }
      : { word: "Deactivated", Icon: Icons.X };

  return (
    <div
      className="px-4 py-8 sm:px-8"
      style={{ fontFamily: brand.fontBody, color: INK, backgroundColor: PAPER }}
    >
      <style>{css}</style>

      <header className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1
              className="text-[40px] leading-[1.05] sm:text-[56px]"
              style={{ fontFamily: brand.fontHeading }}
            >
              Admin console
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed" style={{ color: MUTED }}>
              Who holds which role, and how notes, attachments and personal data are protected.
            </p>
          </div>
          <dl className="text-[12px] leading-relaxed" style={{ color: MUTED }}>
            <div className="flex gap-3">
              <dt className={monoLabel}>Signed in</dt>
              <dd style={{ color: INK }}>Ingrid Halvorsen, admin</dd>
            </div>
            <div className="mt-1 flex gap-3">
              <dt className={monoLabel}>Directory</dt>
              <dd>Synced from corporate SSO, 12 min ago</dd>
            </div>
          </dl>
        </div>
        <div className="mt-6 h-[3px]" style={{ backgroundColor: INK }} />
      </header>

      <div className="mx-auto mt-8 max-w-6xl">
        <Tabs
          tabs={[
            { key: "people", label: "People and roles" },
            { key: "posture", label: "Security posture" },
          ]}
          active={tab}
          onChange={(k) => {
            setTab(k);
            setFlash("");
          }}
        />
      </div>

      {memberPreview ? (
        <section
          className="bs-in mx-auto mt-8 max-w-3xl p-6 sm:p-8"
          style={box}
          aria-labelledby="denied-h"
        >
          <p className={monoLabel} style={{ color: MUTED }}>
            Member view
          </p>
          <h2
            id="denied-h"
            className="mt-3 text-[28px] leading-tight"
            style={{ fontFamily: brand.fontHeading }}
          >
            You do not have permission to manage roles
          </h2>
          <p className="mt-4 max-w-prose text-[15px] leading-relaxed" style={{ color: MUTED }}>
            Members read and edit notes in the spaces they belong to. Assigning roles and
            deactivating accounts is an admin-only action, so this request is refused and nothing
            was changed.
          </p>
          <p className="mt-3 max-w-prose text-[15px] leading-relaxed" style={{ color: MUTED }}>
            Ask an admin to make the change: Ingrid Halvorsen or Tomás Ferreira.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              className="bs-f"
              style={{ backgroundColor: INK, color: PAPER, borderRadius: 0 }}
              onClick={() => setMemberPreview(false)}
            >
              Back to the admin view
            </Button>
            <Button
              className="bs-f"
              style={{
                backgroundColor: "transparent",
                color: INK,
                border: "3px solid " + INK,
                borderRadius: 0,
              }}
              onClick={() => navigate("home")}
            >
              Go to home
            </Button>
          </div>
        </section>
      ) : tab === "people" ? (
        <section className="mx-auto mt-8 max-w-6xl" aria-labelledby="people-h">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2
              id="people-h"
              className="text-[26px] leading-tight"
              style={{ fontFamily: brand.fontHeading }}
            >
              <span className="mr-2 text-[14px] align-middle" style={{ color: MUTED }}>
                § 01
              </span>
              Directory
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                className="bs-f"
                aria-pressed={memberPreview}
                style={{
                  backgroundColor: "transparent",
                  color: MUTED,
                  border: "1px solid " + HAIR,
                  borderRadius: 0,
                }}
                onClick={() => setMemberPreview(true)}
              >
                Preview the member view
              </Button>
              <Button
                className="bs-f"
                style={{
                  backgroundColor: "transparent",
                  color: INK,
                  border: "3px solid " + INK,
                  borderRadius: 0,
                }}
                onClick={reload}
              >
                Reload directory
              </Button>
            </div>
          </div>

          <div
            className="mt-6 grid grid-cols-1 sm:grid-cols-3"
            style={{ border: "3px solid " + INK }}
          >
            <Stat
              label="People"
              value={String(people.length)}
              hint="In the corporate directory"
              className="p-5"
            />
            <div style={{ borderLeft: "1px solid " + HAIR }}>
              <Stat
                label="Admins"
                value={String(admins.length)}
                hint="Can change roles"
                className="p-5"
              />
            </div>
            <div style={{ borderLeft: "1px solid " + HAIR }}>
              <Stat
                label="Deactivated"
                value={String(people.filter((p) => !p.is_active).length)}
                hint="Sessions ended"
                className="p-5"
              />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-end gap-4">
            <div className="min-w-[220px] flex-1">
              <Label htmlFor="find" className={monoLabel}>
                Find a person
              </Label>
              <Input
                id="find"
                className="bs-f mt-2"
                style={{ border: "3px solid " + INK, borderRadius: 0, backgroundColor: PAPER }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Name or work email"
              />
            </div>
            <div className="w-full sm:w-56">
              <Label htmlFor="rolef" className={monoLabel}>
                Role
              </Label>
              <Select
                id="rolef"
                className="bs-f mt-2"
                style={{ border: "3px solid " + INK, borderRadius: 0, backgroundColor: PAPER }}
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                options={[{ value: "all", label: "All roles" }].concat(
                  ROLES.map((r) => ({ value: r.value, label: r.label })),
                )}
              />
            </div>
          </div>

          <p
            role="status"
            aria-live="polite"
            className="mt-4 min-h-[20px] text-[13px]"
            style={{ color: INK }}
          >
            {flash ? (
              <span
                className="bs-in inline-block px-1"
                style={{ boxShadow: "inset 0 -8px 0 " + ACCENT }}
              >
                {flash}
              </span>
            ) : null}
          </p>

          {pending ? (
            <div
              role="alertdialog"
              aria-modal="false"
              aria-labelledby="confirm-h"
              className="bs-in mt-2 p-5"
              style={{ ...box, boxShadow: "6px 6px 0 " + ACCENT }}
            >
              <h3 id="confirm-h" className="text-[18px] font-semibold">
                {pending.kind === "role"
                  ? "Change " + pending.person.display_name + " to " + labelFor(pending.next) + "?"
                  : null}
                {pending.kind === "deactivate"
                  ? "Deactivate " + pending.person.display_name + "?"
                  : null}
                {pending.kind === "reactivate"
                  ? "Reactivate " + pending.person.display_name + "?"
                  : null}
              </h3>
              <p className="mt-2 max-w-prose text-[14px] leading-relaxed" style={{ color: MUTED }}>
                {pending.kind === "role"
                  ? (ROLES.find((r) => r.value === pending.next) || {}).note +
                    ". The change takes effect on their next action."
                  : null}
                {pending.kind === "deactivate"
                  ? "Their active sessions end at once and they lose access to every space and note. You can reactivate them later."
                  : null}
                {pending.kind === "reactivate"
                  ? "They will be able to sign in through corporate SSO again, with the " +
                    labelFor(pending.person.role) +
                    " role."
                  : null}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button
                  ref={confirmRef}
                  className="bs-f"
                  style={{
                    backgroundColor: ACCENT,
                    color: INK,
                    border: "3px solid " + INK,
                    borderRadius: 0,
                    fontWeight: 600,
                  }}
                  onClick={apply}
                >
                  {pending.kind === "role"
                    ? "Apply the role"
                    : pending.kind === "deactivate"
                      ? "Deactivate the account"
                      : "Reactivate the account"}
                </Button>
                <Button
                  className="bs-f"
                  style={{
                    backgroundColor: "transparent",
                    color: INK,
                    border: "3px solid " + INK,
                    borderRadius: 0,
                  }}
                  onClick={() => {
                    setPending(null);
                    setDraft((d) => {
                      const n = { ...d };
                      delete n[pending.person.id];
                      return n;
                    });
                  }}
                >
                  Keep it as it is
                </Button>
              </div>
            </div>
          ) : null}

          <div className="mt-4 overflow-x-auto" style={box}>
            <div className="min-w-[760px]">
              <Table
                className="w-full"
                style={{ fontVariantNumeric: "tabular-nums", borderCollapse: "collapse" }}
              >
                <THead>
                  <TR style={{ backgroundColor: INK }}>
                    {["Person", "Role", "Status", "Last seen", "Account"].map((h, i) => (
                      <TH
                        key={h}
                        className={monoLabel + " px-4 py-3 text-left"}
                        style={{ color: PAPER, fontWeight: 500 }}
                      >
                        {i === 4 ? <span className="sr-only">Account actions</span> : h}
                        {i === 4 ? <span aria-hidden="true">{h}</span> : null}
                      </TH>
                    ))}
                  </TR>
                </THead>
                <TBody>
                  {loading
                    ? [0, 1, 2, 3, 4].map((i) => (
                        <TR key={"sk" + i}>
                          {[220, 120, 90, 110, 80].map((w, j) => (
                            <TD
                              key={j}
                              className="px-4 py-4"
                              style={{ borderBottom: "1px solid " + HAIR }}
                            >
                              <span
                                className="bs-sk block h-3"
                                style={{ width: w, backgroundColor: INK }}
                              />
                            </TD>
                          ))}
                        </TR>
                      ))
                    : visible.map((p) => {
                        const st = statusWord(p);
                        const busy = savingId === p.id;
                        const self = p.id === CURRENT_USER_ID;
                        return (
                          <TR
                            key={p.id}
                            style={{ opacity: busy ? 0.6 : 1, transition: "opacity .15s ease" }}
                          >
                            <TD
                              className="px-4 py-4 align-top"
                              style={{ borderBottom: "1px solid " + HAIR }}
                            >
                              <span className="flex items-start gap-3">
                                <Avatar name={p.display_name} />
                                <span>
                                  <span className="block text-[15px] font-semibold">
                                    {p.display_name}
                                    {self ? (
                                      <span className="ml-2 text-[12px]" style={{ color: MUTED }}>
                                        (you)
                                      </span>
                                    ) : null}
                                  </span>
                                  <span className="block text-[13px]" style={{ color: MUTED }}>
                                    {p.email}
                                  </span>
                                </span>
                              </span>
                            </TD>
                            <TD
                              className="px-4 py-4 align-top"
                              style={{ borderBottom: "1px solid " + HAIR }}
                            >
                              <Label htmlFor={"role-" + p.id} className="sr-only">
                                Role for {p.display_name}
                              </Label>
                              <Select
                                id={"role-" + p.id}
                                className="bs-f w-44"
                                style={{
                                  border: "3px solid " + INK,
                                  borderRadius: 0,
                                  backgroundColor: PAPER,
                                }}
                                value={draft[p.id] || p.role}
                                disabled={busy}
                                onChange={(e) => askRole(p, e.target.value)}
                                options={ROLES.map((r) => ({ value: r.value, label: r.label }))}
                              />
                              {rowError && rowError.id === p.id ? (
                                <p
                                  role="alert"
                                  className="bs-in mt-2 max-w-[260px] text-[12px] leading-snug"
                                  style={{
                                    color: INK,
                                    borderLeft: "3px solid " + ACCENT,
                                    paddingLeft: 8,
                                  }}
                                >
                                  {rowError.message}
                                </p>
                              ) : null}
                            </TD>
                            <TD
                              className="px-4 py-4 align-top"
                              style={{ borderBottom: "1px solid " + HAIR }}
                            >
                              <Badge
                                className="inline-flex items-center gap-2 px-2 py-1 text-[12px]"
                                style={{
                                  borderRadius: 0,
                                  border: "1px solid " + INK,
                                  backgroundColor: p.is_active ? "transparent" : INK,
                                  color: p.is_active ? INK : PAPER,
                                }}
                              >
                                <st.Icon size={13} aria-hidden="true" />
                                {st.word}
                              </Badge>
                            </TD>
                            <TD
                              className="px-4 py-4 align-top text-[13px]"
                              style={{ borderBottom: "1px solid " + HAIR, color: MUTED }}
                            >
                              {p.last_seen}
                            </TD>
                            <TD
                              className="px-4 py-4 align-top"
                              style={{ borderBottom: "1px solid " + HAIR }}
                            >
                              {busy ? (
                                <span className="text-[12px]" style={{ color: MUTED }}>
                                  Applying…
                                </span>
                              ) : (
                                <Button
                                  className="bs-f"
                                  disabled={self}
                                  title={
                                    self ? "You cannot deactivate your own account" : undefined
                                  }
                                  style={{
                                    backgroundColor: "transparent",
                                    color: self ? MUTED : INK,
                                    border: "1px solid " + (self ? HAIR : INK),
                                    borderRadius: 0,
                                    cursor: self ? "not-allowed" : "pointer",
                                  }}
                                  onClick={() => {
                                    if (self) return;
                                    setFlash("");
                                    setPending({
                                      kind: p.is_active ? "deactivate" : "reactivate",
                                      person: p,
                                    });
                                  }}
                                >
                                  {p.is_active ? "Deactivate" : "Reactivate"}
                                </Button>
                              )}
                              {self ? (
                                <span className="mt-1 block text-[12px]" style={{ color: MUTED }}>
                                  Your own account
                                </span>
                              ) : null}
                            </TD>
                          </TR>
                        );
                      })}
                </TBody>
              </Table>

              {!loading && visible.length === 0 ? (
                <div className="p-8">
                  <Empty
                    title="Nobody matches that filter"
                    description={
                      query
                        ? 'No one in the directory matches "' +
                          query +
                          '" with the role filter you set. Check the spelling, or widen the role filter.'
                        : "No one currently holds the " + labelFor(roleFilter) + " role."
                    }
                    action={
                      <Button
                        className="bs-f"
                        style={{ backgroundColor: INK, color: PAPER, borderRadius: 0 }}
                        onClick={() => {
                          setQuery("");
                          setRoleFilter("all");
                        }}
                      >
                        Clear the filters
                      </Button>
                    }
                  />
                </div>
              ) : null}
            </div>
          </div>

          <p className="mt-4 text-[12px] leading-relaxed" style={{ color: MUTED }}>
            Roles come from this console, not from the identity provider. People sign in with
            corporate SSO, so no password is held here.
          </p>
        </section>
      ) : (
        <section className="mx-auto mt-8 max-w-6xl" aria-labelledby="posture-h">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2
              id="posture-h"
              className="text-[26px] leading-tight"
              style={{ fontFamily: brand.fontHeading }}
            >
              <span className="mr-2 text-[14px] align-middle" style={{ color: MUTED }}>
                § 02
              </span>
              Encryption and sessions
            </h2>
            <p className="flex items-center gap-2 text-[12px]" style={{ color: MUTED }}>
              <Icons.Clock size={14} aria-hidden="true" />
              Last full check 14 Dec 2026, 06:40 UTC. Checks run hourly.
            </p>
          </div>

          <ul className="mt-6" style={box}>
            {POSTURE.map((item, i) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8"
                style={{ borderTop: i === 0 ? "none" : "1px solid " + HAIR }}
              >
                <div className="max-w-prose">
                  <h3 className="text-[16px] font-semibold">{item.area}</h3>
                  <p className="mt-1 text-[14px] leading-relaxed" style={{ color: MUTED }}>
                    {item.detail}
                  </p>
                </div>
                <div
                  className="shrink-0 sm:text-right"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  <span
                    className="inline-flex items-center gap-2 px-2 py-1 text-[13px] font-semibold"
                    style={{
                      border: "1px solid " + INK,
                      backgroundColor: item.ok ? "transparent" : ACCENT,
                      color: INK,
                    }}
                  >
                    {item.ok ? (
                      <Icons.CheckCircle size={14} aria-hidden="true" />
                    ) : (
                      <Icons.AlertCircle size={14} aria-hidden="true" />
                    )}
                    {item.status}
                  </span>
                  <span className="mt-2 block text-[12px]" style={{ color: MUTED }}>
                    Checked {item.checked}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="p-6" style={{ border: "3px solid " + INK }}>
              <h3 className="text-[18px]" style={{ fontFamily: brand.fontHeading }}>
                Where the keys live
              </h3>
              <p className="mt-3 text-[14px] leading-relaxed" style={{ color: MUTED }}>
                Storage and SSO secrets sit in the platform secret store and are set at deploy time,
                for example <code>&lt;object-storage-access-key&gt;</code> and{" "}
                <code>&lt;sso-client-secret&gt;</code>. They are never read back into this console.
              </p>
            </div>
            <div className="p-6" style={{ border: "3px solid " + INK }}>
              <h3 className="text-[18px]" style={{ fontFamily: brand.fontHeading }}>
                Rotation needs a decision
              </h3>
              <p className="mt-3 text-[14px] leading-relaxed" style={{ color: MUTED }}>
                The attachment bucket key is due for rotation on 09 Jan 2027. Rotation is run by the
                platform team from the infrastructure pipeline, not from here.
              </p>
              <Button
                className="bs-f mt-5"
                style={{ backgroundColor: INK, color: PAPER, borderRadius: 0 }}
                onClick={() => setFlash("")}
                disabled
              >
                Rotation runs in the pipeline
              </Button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
