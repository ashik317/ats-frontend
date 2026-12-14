"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Trash2, Users } from "lucide-react";
import { api, ApiError, mediaUrl, withQuery } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Paginated, User } from "@/lib/types";
import { ROLES, label } from "@/lib/choices";
import { formatDate, fullName, initials } from "@/lib/format";
import { useToast } from "@/components/toast";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  Modal,
  PageHeader,
  Pagination,
  Select,
} from "@/components/ui";

const roleTone = { ADMIN: "red", RECRUITER: "purple", CANDIDATE: "blue" } as const;

export default function UsersPage() {
  const { isAdmin, user: me } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setPage(1), [debounced, role]);

  const users = useApi<Paginated<User>>(isAdmin ? withQuery("/user/", { page, search: debounced, user_type: role }) : null);

  if (!isAdmin) return <p className="py-16 text-center text-sm text-slate-500">Only admins can manage users.</p>;

  const changeRole = async (user: User, userType: string) => {
    try {
      const updated = await api<User>(`/user/${user.alias}/`, { method: "PATCH", body: { user_type: userType } });
      users.setData((data) => data && { ...data, results: data.results.map((u) => (u.alias === updated.alias ? updated : u)) });
      toast.success(`${fullName(user)} is now ${label(ROLES, userType).toLowerCase()}.`);
    } catch (err) {
      toast.error(err);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/user/${deleting.alias}/`, { method: "DELETE" });
      toast.success("User deleted.");
      setDeleting(null);
      users.reload();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Users"
        description="Every account on the platform."
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> Add user
          </Button>
        }
      />
      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
          <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 shadow-sm">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or phone"
              className="h-10 w-full bg-transparent text-sm outline-none"
            />
          </label>
          <Select value={role} onChange={(e) => setRole(e.target.value)} placeholder="All roles" options={ROLES} />
        </div>
      </Card>
      <Card>
        {users.loading ? (
          <Loading />
        ) : users.error ? (
          <div className="p-5">
            <ErrorBox error={users.error} />
          </div>
        ) : users.data?.results.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.data.results.map((user) => (
                  <tr key={user.alias} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar text={initials(user)} src={mediaUrl(user.profile_image)} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{fullName(user)}</p>
                          <p className="truncate text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{user.phone || "—"}</td>
                    <td className="px-5 py-3">
                      {user.alias === me?.alias ? (
                        <Badge tone={roleTone[user.user_type]}>{label(ROLES, user.user_type)}</Badge>
                      ) : (
                        <Select
                          className="h-8 w-36 text-xs"
                          aria-label="Role"
                          value={user.user_type}
                          onChange={(e) => changeRole(user, e.target.value)}
                          options={ROLES}
                        />
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatDate(user.created_at)}</td>
                    <td className="px-5 py-3 text-right">
                      {user.alias !== me?.alias && (
                        <Button variant="ghost" size="sm" aria-label="Delete user" onClick={() => setDeleting(user)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={<Users className="h-5 w-5" />} title="No users found" />
        )}
      </Card>
      {users.data && <Pagination page={page} count={users.data.count} onChange={setPage} />}

      {creating && (
        <CreateUserModal
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            users.reload();
            toast.success("User created.");
          }}
        />
      )}

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        size="sm"
        title="Delete this user?"
        description="Their applications, files and notifications are deleted too. This can't be undone."
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove} loading={busy}>
              Delete user
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-700">
          {fullName(deleting)} ({deleting?.email})
        </p>
      </Modal>
    </>
  );
}

function CreateUserModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ email: "", password: "", first_name: "", last_name: "", phone: "", user_type: "RECRUITER" });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api("/user/", { method: "POST", body: { ...form, phone: form.phone || null } });
      onSaved();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value });

  return (
    <Modal
      open
      onClose={onClose}
      title="Add user"
      description="Share the password with them; they can change it from their profile."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy} disabled={!form.email || !form.password}>
            Create user
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name">{(id) => <Input id={id} value={form.first_name} onChange={set("first_name")} />}</Field>
        <Field label="Last name">{(id) => <Input id={id} value={form.last_name} onChange={set("last_name")} />}</Field>
        <Field label="Email" required error={fieldError("email")} className="sm:col-span-2">
          {(id) => <Input id={id} type="email" value={form.email} onChange={set("email")} />}
        </Field>
        <Field label="Phone" error={fieldError("phone")}>{(id) => <Input id={id} value={form.phone} onChange={set("phone")} />}</Field>
        <Field label="Role">{(id) => <Select id={id} options={ROLES} value={form.user_type} onChange={set("user_type")} />}</Field>
        <Field label="Password" required error={fieldError("password")} className="sm:col-span-2">
          {(id) => <Input id={id} type="password" autoComplete="new-password" value={form.password} onChange={set("password")} />}
        </Field>
      </div>
      <ErrorBox error={error && !["email", "password", "phone"].some((k) => fieldError(k)) ? error : null} className="mt-4" />
    </Modal>
  );
}
