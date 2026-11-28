"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";

type GoogleApi = {
  accounts: { id: {
    initialize(config: { client_id: string; nonce: string; callback: (result: { credential?: string }) => void; use_fedcm_for_prompt: boolean }): void;
    renderButton(element: HTMLElement, options: { theme: string; size: string; width: number; text: string }): void;
    cancel(): void;
  } };
};

declare global { interface Window { google?: GoogleApi } }

export default function GoogleIdentityButton() {
  const mount = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  const setup = useCallback(async () => {
    if (!window.google || !mount.current) return;
    try {
      const response = await fetch("/api/auth/google/challenge", {
        method: "POST", credentials: "same-origin", headers: { "Cache-Control": "no-store" },
      });
      if (!response.ok) throw new Error("Challenge unavailable.");
      const { clientId, nonce, csrf } = await response.json() as { clientId: string; nonce: string; csrf: string };
      window.google.accounts.id.cancel();
      window.google.accounts.id.initialize({
        client_id: clientId, nonce, use_fedcm_for_prompt: true,
        callback: async ({ credential }) => {
          if (!credential) { setMessage("Google did not return a credential. Try again."); return; }
          setBusy(true);
          setMessage("");
          try {
            const result = await fetch("/api/auth/google/verify", {
              method: "POST", credentials: "same-origin",
              headers: { "Content-Type": "application/json", "x-vetmate-csrf": csrf },
              body: JSON.stringify({ credential }),
            });
            if (!result.ok) throw new Error("Sign-in failed.");
            window.location.assign("/auth");
          } catch {
            setMessage("Google sign-in could not finish. Please retry.");
            setBusy(false);
            setAttempt(value => value + 1);
          }
        },
      });
      mount.current.replaceChildren();
      window.google.accounts.id.renderButton(mount.current, {
        theme: "outline", size: "large", width: Math.min(mount.current.clientWidth, 350), text: "continue_with",
      });
      setMessage("");
    } catch {
      setMessage("Google sign-in is unavailable. Please try again.");
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    const initial = window.setTimeout(() => { void setup(); }, 0);
    const refresh = window.setInterval(() => { void setup(); }, 4 * 60_000);
    return () => { window.clearTimeout(initial); window.clearInterval(refresh); };
  }, [ready, setup, attempt]);

  return (
    <div className="space-y-3">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setReady(true)} onError={() => setMessage("Google sign-in is unavailable. Please try again.")} />
      <div ref={mount} className={`flex min-h-11 w-full justify-center ${busy ? "pointer-events-none opacity-60" : ""}`} aria-label="Continue with Google" />
      {busy && <p role="status" className="text-center text-sm text-slate-600">Signing you in…</p>}
      {message && <div><p role="alert" className="text-sm text-red-700">{message}</p><button type="button" className="min-h-11 underline focus-visible:outline-2" onClick={() => { if (window.google) { setReady(true); setAttempt(value => value + 1); } else window.location.reload(); }}>Retry Google sign-in</button></div>}
    </div>
  );
}
