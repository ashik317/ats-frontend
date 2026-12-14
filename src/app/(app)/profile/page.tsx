"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { api, ApiError, mediaUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { User } from "@/lib/types";
import { NAME_TITLES, ROLES, label } from "@/lib/choices";
import { initials } from "@/lib/format";
import { useToast } from "@/components/toast";
import { Avatar, Badge, Button, Card, CardHeader, ErrorBox, Field, Input, PageHeader, Select } from "@/components/ui";

const FIELDS = ["title", "first_name", "middle_name", "last_name", "phone", "nid", "address", "city", "state", "country", "zip_code"] as const;
type Form = Record<(typeof FIELDS)[number], string>;

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  if (!user) return null;
  return (
    <>
      <PageHeader title="Profile & security" description="Keep your details up to date." />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <ProfileForm user={user} onSaved={setUser} />
        <div className="space-y-6">
          <PhotoCard user={user} onSaved={setUser} />
          <PasswordCard email={user.email} />
        </div>
      </div>
    </>
  );
}

function ProfileForm({ user, onSaved }: { user: User; onSaved: (user: User) => void }) {
  const toast = useToast();
  const [form, setForm] = useState<Form>(
    Object.fromEntries(FIELDS.map((key) => [key, (user[key] as string | null) ?? ""])) as Form,
  );
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // Blank optional fields are stored as null, like the API does.
      const body = Object.fromEntries(FIELDS.map((key) => [key, form[key] || (key === "title" ? "MR" : null)]));
      onSaved(await api<User>("/user/me/", { method: "PATCH", body }));
      toast.success("Profile saved.");
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);
  const input = (key: keyof Form, text: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={text} error={fieldError(key)}>
      {(id) => <Input id={id} value={form[key]} onChange={set(key)} {...props} />}
    </Field>
  );

  return (
    <Card>
      <CardHeader
        title="Personal details"
        action={
          <div className="text-right text-sm">
            <p className="text-slate-500">{user.email}</p>
            <Badge tone="blue">{label(ROLES, user.user_type)}</Badge>
          </div>
        }
      />
      <form onSubmit={save} className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Title">{(id) => <Select id={id} options={NAME_TITLES} value={form.title} onChange={set("title")} />}</Field>
        {input("first_name", "First name")}
        {input("middle_name", "Middle name")}
        {input("last_name", "Last name")}
        {input("phone", "Phone", { type: "tel" })}
        {input("nid", "National ID")}
        <div className="sm:col-span-2">{input("address", "Address")}</div>
        {input("city", "City")}
        {input("state", "State / division")}
        {input("country", "Country")}
        {input("zip_code", "Postcode")}
        <div className="sm:col-span-2">
          <ErrorBox error={error && !FIELDS.some((key) => fieldError(key)) ? error : null} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" loading={busy}>
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

function PhotoCard({ user, onSaved }: { user: User; onSaved: (user: User) => void }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append("profile_image", file);
      onSaved(await api<User>("/user/me/", { method: "PATCH", body: form }));
      toast.success("Photo updated.");
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <Card className="flex items-center gap-4 p-5">
      <Avatar text={initials(user)} src={mediaUrl(user.profile_image)} size="lg" />
      <div>
        <p className="font-medium">Profile photo</p>
        <p className="text-xs text-slate-500">PNG or JPG.</p>
        <Button variant="outline" size="sm" className="mt-2" loading={busy} onClick={() => input.current?.click()}>
          <Camera className="h-4 w-4" /> Change photo
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg"
          className="sr-only"
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
        />
      </div>
    </Card>
  );
}

function PasswordCard({ email }: { email: string }) {
  const toast = useToast();
  const { login } = useAuth();
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.new_password !== form.confirm) {
      setError("The new passwords don't match.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("/user/me/change-password/", {
        method: "POST",
        body: { current_password: form.current_password, new_password: form.new_password },
      });
      // Changing the password ends every session, this one included: log in again.
      await login(email, form.new_password);
      setForm({ current_password: "", new_password: "", confirm: "" });
      toast.success("Password changed. Other devices have been logged out.");
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);

  return (
    <Card>
      <CardHeader title="Change password" />
      <form onSubmit={save} className="space-y-4 p-5">
        <Field label="Current password" error={fieldError("current_password")}>
          {(id) => (
            <Input id={id} type="password" autoComplete="current-password" value={form.current_password} onChange={(e) => setForm({ ...form, current_password: e.target.value })} />
          )}
        </Field>
        <Field label="New password" error={fieldError("new_password")}>
          {(id) => (
            <Input id={id} type="password" autoComplete="new-password" value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} />
          )}
        </Field>
        <Field label="Confirm new password">
          {(id) => (
            <Input id={id} type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          )}
        </Field>
        <ErrorBox error={error instanceof ApiError && (fieldError("current_password") || fieldError("new_password")) ? null : error} />
        <Button type="submit" loading={busy} disabled={!form.current_password || !form.new_password}>
          Change password
        </Button>
      </form>
    </Card>
  );
}
