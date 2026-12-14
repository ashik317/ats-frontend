"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Button, ErrorBox, Field, Input, Loading } from "@/components/ui";

// The API emails a link to PASSWORD_RESET_URL?uid=...&token=... (default: this page).
function ResetForm() {
  const params = useSearchParams();
  const uid = params.get("uid") || "";
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (!uid || !token)
    return (
      <>
        <ErrorBox error="This reset link is incomplete. Open the link from your email again." />
        <Link href="/forgot-password" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">
          Request a new link
        </Link>
      </>
    );

  if (done)
    return (
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Password changed</h1>
        <p className="mt-2 text-sm text-slate-500">You can now log in with your new password.</p>
        <Link href="/login" className="mt-6 inline-block text-sm font-medium text-brand-700 hover:underline">
          Go to log in
        </Link>
      </div>
    );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("/password-reset/confirm/", {
        method: "POST",
        anonymous: true,
        body: { uid, token, new_password: password },
      });
      setDone(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Choose a new password</h1>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label="New password" error={error instanceof ApiError ? error.field("new_password") : undefined}>
          {(id) => (
            <Input id={id} type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
        </Field>
        <Field label="Confirm new password">
          {(id) => (
            <Input id={id} type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          )}
        </Field>
        <ErrorBox error={error instanceof ApiError && error.field("new_password") ? null : error} />
        <Button type="submit" className="w-full" loading={busy}>
          Change password
        </Button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ResetForm />
    </Suspense>
  );
}
