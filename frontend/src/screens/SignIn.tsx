// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

const PRODUCT = "NOTES_APP_new";
const SCREEN = "Sign in";
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const ORG = "Nordgrid";
const DOMAIN = "nordgrid.com";
const DIRECTORIES = [
  { value: "staff-saml", label: "Nordgrid staff directory (SAML)" },
  { value: "contractor-oidc", label: "Contractor directory (OIDC)" },
];

export default function Screen() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [directory, setDirectory] = React.useState("staff-saml");
  const [phase, setPhase] = React.useState("idle"); // idle | checking | error | done
  const [helpOpen, setHelpOpen] = React.useState(false);

  const thick = `3px solid ${brand.primaryColor}`;
  const hard = `8px 8px 0 ${brand.primaryColor}`;
  const field = { border: thick, borderRadius: brand.radius, height: 48, backgroundColor: "transparent", fontFamily: MONO };
  const blockButton = {
    backgroundColor: brand.primaryColor,
    color: brand.backgroundColor,
    border: thick,
    borderRadius: brand.radius,
    boxShadow: `4px 4px 0 ${brand.accentColor}`,
    fontFamily: MONO,
  };

  const directoryLabel = (DIRECTORIES.find((d) => d.value === directory) || DIRECTORIES[0]).label;
  const checking = phase === "checking";

  React.useEffect(() => {
    if (phase !== "checking") return undefined;
    const t = setTimeout(() => {
      const accepted = email.trim().toLowerCase().endsWith("@" + DOMAIN);
      setPhase(accepted ? "done" : "error");
    }, 900);
    return () => clearTimeout(t);
  }, [phase, email]);

  return (
    <div className="flex min-h-screen flex-col px-12 py-8" style={{ color: brand.primaryColor, fontFamily: brand.fontBody }}>
      <style>{`
        @keyframes ed-rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .ed-rise { animation: ed-rise 160ms ease-out both; }
        @media (prefers-reduced-motion: reduce) { .ed-rise { animation: none; } }
      `}</style>

      <header className="flex items-center justify-between pb-4" style={{ borderBottom: thick, fontFamily: MONO }}>
        <p className="text-sm font-bold uppercase tracking-[0.25em]">{PRODUCT}</p>
        <p className="text-xs uppercase">Enterprise SSO / SAML + OIDC / No local passwords</p>
      </header>

      <div className="grid flex-1 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-center gap-14 py-10">
        <h1 className="text-[120px] font-bold leading-[0.85] tracking-tight" style={{ fontFamily: brand.fontHeading }}>
          {SCREEN}
          <span style={{ color: brand.accentColor }}>.</span>
        </h1>

        <main className="p-8" style={{ border: thick, boxShadow: hard, borderRadius: brand.radius, backgroundColor: brand.backgroundColor }}>
          {phase === "done" ? (
            <div className="space-y-6">
              <p role="status" className="text-2xl font-bold" style={{ fontFamily: brand.fontHeading }}>
                Identity confirmed by {ORG} SSO.
              </p>
              <p className="text-xs uppercase leading-relaxed" style={{ fontFamily: MONO }}>
                Signed in as {email.trim().toLowerCase()} through {directoryLabel}. This session ends when you sign out, or after 30 minutes idle.
              </p>
              <button
                type="button"
                onClick={() => navigate("home")}
                className="h-14 w-full text-sm font-bold uppercase tracking-[0.25em] transition-transform active:translate-x-1 active:translate-y-1"
                style={blockButton}
              >
                Open home
              </button>
            </div>
          ) : (
            <form
              className="space-y-6"
              onSubmit={(e) => {
                e.preventDefault();
                if (checking) return;
                setPhase("checking");
              }}
            >
              {phase === "idle" ? (
                <p role="status" className="flex gap-3 p-3 text-xs uppercase leading-relaxed" style={{ border: thick, borderRadius: brand.radius, fontFamily: MONO }}>
                  <Icons.Clock className="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Session ended at 09:14 after 30 minutes idle. Sign in again to carry on.</span>
                </p>
              ) : null}

              {phase === "error" ? (
                <p role="alert" className="ed-rise flex gap-3 p-3 text-xs uppercase leading-relaxed" style={{ border: thick, borderRadius: brand.radius, backgroundColor: brand.accentColor, fontFamily: MONO }}>
                  <Icons.AlertCircle className="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Rejected: {email.trim().toLowerCase() || "that address"} is not in the {ORG} directory, so no session was created. Use your @{DOMAIN} work address, or ask the service desk to add you to Notes app users.
                  </span>
                </p>
              ) : null}

              <div className="space-y-2">
                <label htmlFor="ed-email" className="block text-xs font-bold uppercase tracking-[0.2em]" style={{ fontFamily: MONO }}>01 / Work email</label>
                <input
                  id="ed-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={`sara.lindqvist@${DOMAIN}`}
                  aria-describedby="ed-email-help"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (phase === "error") setPhase("idle"); }}
                  className="w-full px-3 text-sm outline-none"
                  style={field}
                />
                <p id="ed-email-help" className="text-xs uppercase" style={{ fontFamily: MONO }}>Routes you to the right {ORG} identity provider.</p>
              </div>

              <div className="space-y-2">
                <label htmlFor="ed-directory" className="block text-xs font-bold uppercase tracking-[0.2em]" style={{ fontFamily: MONO }}>02 / Directory</label>
                <select
                  id="ed-directory"
                  value={directory}
                  onChange={(e) => setDirectory(e.target.value)}
                  className="w-full px-3 text-sm outline-none"
                  style={field}
                >
                  {DIRECTORIES.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={checking}
                className="h-14 w-full text-sm font-bold uppercase tracking-[0.25em] transition-transform active:translate-x-1 active:translate-y-1 disabled:opacity-60"
                style={blockButton}
              >
                {checking ? "Opening " + ORG + " SSO" : <>Continue with {ORG} SSO <span aria-hidden="true">→</span></>}
              </button>
            </form>
          )}

          <p className="mt-6 text-xs uppercase" style={{ fontFamily: MONO }}>
            No {ORG} access yet?{" "}
            <button
              type="button"
              aria-expanded={helpOpen}
              aria-controls="ed-access-help"
              onClick={() => setHelpOpen((v) => !v)}
              className="font-bold underline underline-offset-4"
            >
              How access is granted
            </button>
          </p>
          {helpOpen ? (
            <p id="ed-access-help" className="ed-rise mt-3 p-3 text-xs uppercase leading-relaxed" style={{ border: thick, borderRadius: brand.radius, fontFamily: MONO }}>
              Accounts come from the {ORG} directory. Ask the IT service desk on extension 4100 to add you to the Notes app group, then sign in again. There is no separate password to set here.
            </p>
          ) : null}
        </main>
      </div>

      <footer className="flex justify-between pt-3 text-xs uppercase" style={{ borderTop: thick, fontFamily: MONO }}>
        <span>© {PRODUCT}</span>
        <span>Session policy / Data protection / IT service desk ext. 4100</span>
      </footer>
    </div>
  );
}
