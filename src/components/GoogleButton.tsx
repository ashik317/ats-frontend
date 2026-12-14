"use client";

import { useEffect, useRef, useState } from "react";
import { api, ApiError, type Tokens } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Role, User } from "@/lib/types";
import { Button, ErrorBox, Field, Input, Modal } from "./ui";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void;
          renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

let scriptPromise: Promise<void> | null = null;
function loadScript() {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error("Could not load Google Sign-In."));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

/**
 * Google Sign-In. Shown only when NEXT_PUBLIC_GOOGLE_CLIENT_ID is set.
 * If the email already has a password account, the API asks for that password once.
 */
export function GoogleButton({ userType = "CANDIDATE", onDone }: { userType?: Role; onDone: (user: User) => void }) {
  const { loginWithTokens } = useAuth();
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const userTypeRef = useRef(userType);
  userTypeRef.current = userType;

  const exchange = async (credential: string, withPassword?: string) => {
    const result = await api<Tokens & { created: boolean }>("/google-login/", {
      method: "POST",
      anonymous: true,
      body: { id_token: credential, user_type: userTypeRef.current, ...(withPassword ? { password: withPassword } : {}) },
    });
    const user = await loginWithTokens({ access: result.access, refresh: result.refresh });
    onDone(user);
  };

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !container.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: async ({ credential }) => {
            setError(null);
            try {
              await exchange(credential);
            } catch (err) {
              if (err instanceof ApiError && err.field("password")) {
                setPending(credential);
                setPasswordError(undefined);
              } else setError(err);
            }
          },
        });
        window.google.accounts.id.renderButton(container.current, {
          theme: "outline",
          size: "large",
          width: container.current.offsetWidth || 360,
          text: "continue_with",
        });
      })
      .catch(setError);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!CLIENT_ID) return null;

  const connect = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await exchange(pending, password);
      setPending(null);
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.field("password") || err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="relative my-6 text-center text-xs uppercase tracking-wide text-slate-400">
        <span className="relative z-10 bg-white px-2">or</span>
        <span className="absolute inset-x-0 top-1/2 h-px bg-slate-200" />
      </div>
      <div ref={container} className="flex w-full justify-center" />
      <ErrorBox error={error} className="mt-3" />
      <Modal
        open={!!pending}
        onClose={() => setPending(null)}
        size="sm"
        title="Connect your Google account"
        description="An account with this email already exists. Enter its password once to connect Google."
        footer={
          <>
            <Button variant="outline" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button onClick={connect} loading={busy} disabled={!password}>
              Connect
            </Button>
          </>
        }
      >
        <Field label="Password" error={passwordError}>
          {(id) => (
            <Input
              id={id}
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && connect()}
            />
          )}
        </Field>
      </Modal>
    </>
  );
}
