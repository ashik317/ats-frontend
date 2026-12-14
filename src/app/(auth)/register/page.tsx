"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Briefcase, UserRound } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { safeNext } from "@/lib/format";
import type { Role } from "@/lib/types";
import { GoogleButton } from "@/components/GoogleButton";
import { Button, cn, ErrorBox, Field, Input, Loading } from "@/components/ui";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { login, user, loading } = useAuth();
  const [role, setRole] = useState<Role>(params.get("role") === "RECRUITER" ? "RECRUITER" : "CANDIDATE");
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState<ApiError | unknown>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace(next);
  }, [loading, user, next, router]);

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/user/", {
        method: "POST",
        anonymous: true,
        body: { ...form, phone: form.phone || null, user_type: role },
      });
      await login(form.email, form.password);
      router.replace(role === "RECRUITER" && next === "/dashboard" ? "/companies/new?welcome=1" : next);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);
  const otherErrors =
    error instanceof ApiError
      ? Object.keys((error.data as object) || {}).some((key) => !(key in form))
        ? error
        : null
      : error;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-slate-500">It takes less than a minute.</p>

      <div className="mt-6 grid grid-cols-2 gap-2">
        {(
          [
            { value: "CANDIDATE", title: "I'm looking for a job", icon: UserRound },
            { value: "RECRUITER", title: "I'm hiring", icon: Briefcase },
          ] as const
        ).map(({ value, title, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setRole(value)}
            className={cn(
              "flex flex-col items-start gap-2 rounded-xl border p-3 text-left text-sm font-medium transition",
              role === value
                ? "border-brand-500 bg-brand-50 text-brand-800 ring-1 ring-brand-500"
                : "border-slate-200 text-slate-700 hover:border-slate-300",
            )}
          >
            <Icon className="h-5 w-5" />
            {title}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" error={fieldError("first_name")}>
            {(id) => <Input id={id} autoComplete="given-name" value={form.first_name} onChange={set("first_name")} />}
          </Field>
          <Field label="Last name" error={fieldError("last_name")}>
            {(id) => <Input id={id} autoComplete="family-name" value={form.last_name} onChange={set("last_name")} />}
          </Field>
        </div>
        <Field label="Email" required error={fieldError("email")}>
          {(id) => <Input id={id} type="email" autoComplete="email" required value={form.email} onChange={set("email")} />}
        </Field>
        <Field label="Phone" error={fieldError("phone")}>
          {(id) => <Input id={id} type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} />}
        </Field>
        <Field label="Password" required error={fieldError("password")} hint="At least 8 characters, not too common.">
          {(id) => (
            <Input id={id} type="password" autoComplete="new-password" required value={form.password} onChange={set("password")} />
          )}
        </Field>
        <ErrorBox error={otherErrors} />
        <Button type="submit" className="w-full" loading={busy}>
          Create account
        </Button>
      </form>

      <GoogleButton userType={role} onDone={(created) => router.replace(created.user_type === "RECRUITER" ? "/companies" : next)} />

      <p className="mt-8 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<Loading />}>
      <RegisterForm />
    </Suspense>
  );
}
