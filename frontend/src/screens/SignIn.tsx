import React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { Button } from "@/lib/ui";
import { api } from "@/api/client";
import { API_BASE_URL, setSessionToken } from "@/lib/api";

const PRODUCT = "NOTES_APP_new";
const SCREEN = "Sign in";

// AC-002: a single, clear wording shown whenever the IdP rejects the exchange or this
// identity is not authorised. No session is created in either case.
const SIGN_IN_FAILED_MESSAGE =
  "Sign-in failed: the identity provider rejected the request, or this identity is not authorised. You are not signed in, and no session was created.";

type Phase = "idle" | "starting" | "callback" | "error";

// Reads the IdP's callback query (`code` or `assertion`) from the current URL, the way
// the corporate IdP hands it back after AC-001's exchange.
function readCallbackParams(): { code: string | null; assertion: string | null } | null {
  if (typeof window === "undefined") return null;
  const search = new URLSearchParams(window.location.search);
  const code = search.get("code");
  const assertion = search.get("assertion");
  if (code === null && assertion === null) return null;
  return { code, assertion };
}

export default function Screen() {
  const navigate = useNavigate();
  const [phase, setPhase] = React.useState<Phase>("idle");

  React.useEffect(() => {
    const params = readCallbackParams();
    if (!params) return;

    let cancelled = false;
    setPhase("callback");

    async function run() {
      const { data, error } = await api.GET("/auth/sso/callback", {
        params: { query: { code: params!.code, assertion: params!.assertion } },
      });
      if (cancelled) return;
      if (error || !data) {
        setPhase("error");
        return;
      }

      // AC-001: once the IdP's assertion/code is validated, the bearer token this call
      // returned is the session -- store it before any later call relies on it.
      setSessionToken(data.token);

      const identity = await api.GET("/me");
      if (cancelled) return;
      if (identity.error || !identity.data) {
        setPhase("error");
        return;
      }

      navigate("home");
    }

    void run();
    return () => {
      cancelled = true;
    };
    // Runs once: the callback query is read from the URL this screen loaded with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startSignIn() {
    setPhase("starting");
    if (typeof window !== "undefined") {
      window.location.href = `${API_BASE_URL.replace(/\/+$/, "")}/auth/sso/login`;
    }
  }

  const busy = phase === "starting" || phase === "callback";

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-8 px-6"
      style={{
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
        backgroundColor: brand.backgroundColor,
      }}
    >
      <h1 className="text-5xl font-bold" style={{ fontFamily: brand.fontHeading }}>
        {SCREEN}
      </h1>

      <div
        className="w-full max-w-sm space-y-6 p-8"
        style={{ border: `3px solid ${brand.primaryColor}`, borderRadius: brand.radius }}
      >
        {phase === "callback" ? (
          <p
            role="status"
            data-testid="sign-in-loading"
            className="flex items-center gap-2 text-sm"
          >
            <Icons.Clock aria-hidden="true" />
            Signing you in through corporate SSO…
          </p>
        ) : null}

        {phase === "error" ? (
          <p role="alert" data-testid="sign-in-error" className="flex items-center gap-2 text-sm">
            <Icons.AlertCircle aria-hidden="true" />
            {SIGN_IN_FAILED_MESSAGE}
          </p>
        ) : null}

        {phase === "idle" || phase === "starting" || phase === "error" ? (
          <Button
            type="button"
            data-testid="sso-start-btn"
            disabled={busy}
            onClick={startSignIn}
            className="h-12 w-full"
          >
            {phase === "starting" ? "Opening corporate SSO…" : "Continue with corporate SSO"}
          </Button>
        ) : null}
      </div>

      <p className="text-xs" style={{ fontFamily: brand.fontBody }}>
        {PRODUCT} · No local passwords, authentication is handled by your organisation's SSO
      </p>
    </div>
  );
}
