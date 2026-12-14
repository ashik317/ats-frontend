"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, FileText, GitBranch, Pencil, Plus, Star, Trash2, UserMinus } from "lucide-react";
import { api, fetchAll, mediaUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi, useLoader } from "@/lib/hooks";
import type { CompanyDocument, CompanyLocation, Department, Paginated, Pipeline, PipelineStage, UserRef } from "@/lib/types";
import { DOCUMENT_TYPES, STAGE_TYPES, label } from "@/lib/choices";
import { formatDate, fullName, initials } from "@/lib/format";
import { useToast } from "./toast";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  EmptyState,
  ErrorBox,
  Field,
  Input,
  Loading,
  Modal,
  Select,
  StatusBadge,
  Textarea,
} from "./ui";

/* ------------------------------ Team ------------------------------ */

export function TeamSection({ companyAlias }: { companyAlias: string }) {
  const toast = useToast();
  const { user } = useAuth();
  const members = useApi<UserRef[]>(`/company-list/${companyAlias}/members/`);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/company-list/${companyAlias}/members/`, { method: "POST", body: { email } });
      setEmail("");
      members.reload();
      toast.success("Recruiter added to the team.");
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (member: UserRef) => {
    if (!confirm(`Remove ${fullName(member)} from this company?`)) return;
    try {
      await api(`/company-list/${companyAlias}/members/${member.alias}/`, { method: "DELETE" });
      members.reload();
      toast.success("Removed from the team.");
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <Card>
      <CardHeader title="Team" description="Recruiters who can manage this company's jobs and candidates." />
      <form onSubmit={add} className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row">
        <Input type="email" required placeholder="recruiter@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Button type="submit" loading={busy} className="shrink-0">
          <Plus className="h-4 w-4" /> Add recruiter
        </Button>
      </form>
      {error ? (
        <div className="px-5 pt-4">
          <ErrorBox error={error} />
        </div>
      ) : null}
      <p className="px-5 pt-3 text-xs text-slate-500">They need a recruiter account first: send them to the sign-up page.</p>
      {members.loading ? (
        <Loading />
      ) : (
        <ul className="divide-y divide-slate-100">
          {(members.data ?? []).map((member) => (
            <li key={member.alias} className="flex items-center gap-3 px-5 py-3">
              <Avatar text={initials(member)} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {fullName(member)} {member.alias === user?.alias && <span className="text-slate-400">(you)</span>}
                </p>
                <p className="truncate text-xs text-slate-500">{member.email}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => remove(member)}
                disabled={(members.data?.length ?? 0) <= 1}
                aria-label="Remove"
              >
                <UserMinus className="h-4 w-4 text-red-500" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ------------------------------ Departments & locations ------------------------------ */

type SimpleItem = Department | CompanyLocation;

function SimpleCrud<T extends SimpleItem>({
  title,
  description,
  endpoint,
  companyAlias,
  empty,
  render,
  fields,
}: {
  title: string;
  description: string;
  endpoint: string;
  companyAlias: string;
  empty: Record<string, string>;
  render: (item: T) => { primary: string; secondary?: string | null };
  fields: { key: string; label: string; required?: boolean; textarea?: boolean }[];
}) {
  const toast = useToast();
  const list = useLoader(() => fetchAll<T>(endpoint, { company__alias: companyAlias }), [endpoint, companyAlias]);
  const [editing, setEditing] = useState<{ item?: T; form: Record<string, string> } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!editing) return;
    setBusy(true);
    setError(null);
    const body = {
      ...Object.fromEntries(Object.entries(editing.form).map(([key, value]) => [key, value === "" ? null : value])),
      company: companyAlias,
    };
    try {
      if (editing.item) await api(`${endpoint}${editing.item.id}/`, { method: "PATCH", body });
      else await api(endpoint, { method: "POST", body });
      setEditing(null);
      list.reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item: T) => {
    if (!confirm(`Delete "${render(item).primary}"?`)) return;
    try {
      await api(`${endpoint}${item.id}/`, { method: "DELETE" });
      list.reload();
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <Card>
      <CardHeader
        title={title}
        description={description}
        action={
          <Button size="sm" onClick={() => setEditing({ form: { ...empty } })}>
            <Plus className="h-4 w-4" /> Add
          </Button>
        }
      />
      {list.loading ? (
        <Loading />
      ) : list.data?.length ? (
        <ul className="divide-y divide-slate-100">
          {list.data.map((item) => {
            const { primary, secondary } = render(item);
            return (
              <li key={item.id} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{primary}</p>
                  {secondary && <p className="truncate text-xs text-slate-500">{secondary}</p>}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Edit"
                  onClick={() =>
                    setEditing({
                      item,
                      form: Object.fromEntries(
                        fields.map(({ key }) => [key, ((item as unknown as Record<string, string | null>)[key] ?? "") as string]),
                      ),
                    })
                  }
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" aria-label="Delete" onClick={() => remove(item)}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title={`No ${title.toLowerCase()} yet`} />
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.item ? `Edit ${title.toLowerCase().replace(/s$/, "")}` : `Add ${title.toLowerCase().replace(/s$/, "")}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={save} loading={busy}>
              Save
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <Field key={field.key} label={field.label} required={field.required} className={field.textarea ? "sm:col-span-2" : undefined}>
              {(id) =>
                field.textarea ? (
                  <Textarea
                    id={id}
                    value={editing?.form[field.key] ?? ""}
                    onChange={(e) => setEditing((current) => current && { ...current, form: { ...current.form, [field.key]: e.target.value } })}
                  />
                ) : (
                  <Input
                    id={id}
                    value={editing?.form[field.key] ?? ""}
                    onChange={(e) => setEditing((current) => current && { ...current, form: { ...current.form, [field.key]: e.target.value } })}
                  />
                )
              }
            </Field>
          ))}
        </div>
        <ErrorBox error={error} className="mt-4" />
      </Modal>
    </Card>
  );
}

export function DepartmentsSection({ companyAlias }: { companyAlias: string }) {
  return (
    <SimpleCrud<Department>
      title="Departments"
      description="Group jobs by team, e.g. Engineering or Sales."
      endpoint="/department-list/"
      companyAlias={companyAlias}
      empty={{ name: "", description: "" }}
      fields={[
        { key: "name", label: "Name", required: true },
        { key: "description", label: "Description", textarea: true },
      ]}
      render={(item) => ({ primary: item.name, secondary: item.description })}
    />
  );
}

export function LocationsSection({ companyAlias }: { companyAlias: string }) {
  return (
    <SimpleCrud<CompanyLocation>
      title="Locations"
      description="Offices and sites."
      endpoint="/location-list/"
      companyAlias={companyAlias}
      empty={{ city: "", state: "", country: "", postal_code: "" }}
      fields={[
        { key: "city", label: "City", required: true },
        { key: "state", label: "State / division" },
        { key: "country", label: "Country", required: true },
        { key: "postal_code", label: "Postcode" },
      ]}
      render={(item) => ({
        primary: `${item.city}, ${item.country}`,
        secondary: [item.state, item.postal_code].filter(Boolean).join(" · ") || null,
      })}
    />
  );
}

/* ------------------------------ Documents ------------------------------ */

export function DocumentsSection({ companyAlias }: { companyAlias: string }) {
  const toast = useToast();
  const list = useLoader(() => fetchAll<CompanyDocument>("/document-list/", { company__alias: companyAlias }), [companyAlias]);
  const [type, setType] = useState("terms_and_conditions");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const upload = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("company", companyAlias);
      form.append("document_type", type);
      form.append("document", file);
      await api("/document-list/", { method: "POST", body: form });
      setFile(null);
      list.reload();
      toast.success("Document uploaded.");
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (doc: CompanyDocument) => {
    if (!confirm("Delete this document?")) return;
    try {
      await api(`/document-list/${doc.alias}/`, { method: "DELETE" });
      list.reload();
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <Card>
      <CardHeader title="Documents" description="Public company documents, like terms and privacy policies (PDF or Word)." />
      <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row">
        <Select className="sm:w-56" options={DOCUMENT_TYPES} value={type} onChange={(e) => setType(e.target.value)} />
        <Input type="file" accept=".pdf,.doc,.docx" className="pt-1.5" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <Button onClick={upload} loading={busy} disabled={!file} className="shrink-0">
          Upload
        </Button>
      </div>
      {error ? (
        <div className="px-5 pt-4">
          <ErrorBox error={error} />
        </div>
      ) : null}
      {list.loading ? (
        <Loading />
      ) : list.data?.length ? (
        <ul className="divide-y divide-slate-100">
          {list.data.map((doc) => (
            <li key={doc.alias} className="flex items-center gap-3 px-5 py-3">
              <FileText className="h-5 w-5 text-slate-400" />
              <div className="min-w-0 flex-1">
                <a href={mediaUrl(doc.document) ?? "#"} target="_blank" rel="noreferrer" className="truncate text-sm font-medium hover:text-brand-700">
                  {decodeURIComponent(doc.document.split("/").pop() || "Document")}
                </a>
                <p className="text-xs text-slate-500">
                  {label(DOCUMENT_TYPES, doc.document_type)} · {formatDate(doc.created_at)}
                </p>
              </div>
              <Button variant="ghost" size="sm" aria-label="Delete" onClick={() => remove(doc)}>
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No documents yet" />
      )}
    </Card>
  );
}

/* ------------------------------ Pipelines ------------------------------ */

const DEFAULT_STAGES = [
  { name: "Applied", stage_type: "applied" },
  { name: "Screening", stage_type: "screening" },
  { name: "Interview", stage_type: "interview" },
  { name: "Offer", stage_type: "offer" },
  { name: "Hired", stage_type: "hired" },
];

export function PipelinesSection({ companyAlias }: { companyAlias: string }) {
  const list = useApi<Paginated<Pipeline>>(`/pipeline-list/?company__alias=${companyAlias}`);
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold">Hiring pipelines</h2>
            <p className="mt-0.5 max-w-xl text-sm text-slate-500">
              The stages a candidate moves through. New jobs use the default pipeline; one is created for you with your first
              job. Reaching a stage of type &ldquo;Hired&rdquo; marks the candidate hired.
            </p>
          </div>
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New pipeline
          </Button>
        </div>
      </Card>
      {list.loading ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox error={list.error} />
      ) : list.data?.results.length ? (
        list.data.results.map((pipeline) => <PipelineCard key={pipeline.alias} pipeline={pipeline} onChange={list.reload} />)
      ) : (
        <Card>
          <EmptyState icon={<GitBranch className="h-5 w-5" />} title="No pipelines yet" description="Create one now, or post a job to get the default pipeline." />
        </Card>
      )}
      {creating && (
        <NewPipelineModal
          companyAlias={companyAlias}
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            list.reload();
          }}
        />
      )}
    </div>
  );
}

function NewPipelineModal({ companyAlias, onClose, onSaved }: { companyAlias: string; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [stages, setStages] = useState(DEFAULT_STAGES);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api("/pipeline-list/", {
        method: "POST",
        body: { company: companyAlias, name, is_default: isDefault, stages: stages.filter((s) => s.name.trim()) },
      });
      onSaved();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="New pipeline"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy} disabled={!name}>
            Create pipeline
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" required>
          {(id) => <Input id={id} placeholder="e.g. Engineering hiring" value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Checkbox label="Use as the default for new jobs" checked={isDefault} onChange={setIsDefault} />
        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Stages, in order</p>
          <div className="space-y-2">
            {stages.map((stage, index) => (
              <div key={index} className="flex gap-2">
                <span className="flex h-10 w-8 items-center justify-center text-sm text-slate-400">{index + 1}</span>
                <Input
                  value={stage.name}
                  placeholder="Stage name"
                  onChange={(e) => setStages((list) => list.map((s, i) => (i === index ? { ...s, name: e.target.value } : s)))}
                />
                <Select
                  className="w-40"
                  options={STAGE_TYPES}
                  value={stage.stage_type}
                  onChange={(e) => setStages((list) => list.map((s, i) => (i === index ? { ...s, stage_type: e.target.value } : s)))}
                />
                <Button
                  variant="ghost"
                  aria-label="Remove stage"
                  disabled={stages.length === 1}
                  onClick={() => setStages((list) => list.filter((_, i) => i !== index))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          <Button variant="ghost" size="sm" className="mt-2" onClick={() => setStages((list) => [...list, { name: "", stage_type: "screening" }])}>
            <Plus className="h-4 w-4" /> Add stage
          </Button>
        </div>
        <ErrorBox error={error} />
      </div>
    </Modal>
  );
}

function PipelineCard({ pipeline, onChange }: { pipeline: Pipeline; onChange: () => void }) {
  const toast = useToast();
  const [stages, setStages] = useState<PipelineStage[]>(pipeline.stages);
  const [editingStage, setEditingStage] = useState<{ stage?: PipelineStage; name: string; stage_type: string } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const patchPipeline = async (body: Record<string, unknown>) => {
    try {
      await api(`/pipeline-list/${pipeline.alias}/`, { method: "PATCH", body });
      onChange();
    } catch (err) {
      toast.error(err);
    }
  };

  const removePipeline = async () => {
    if (!confirm(`Delete the "${pipeline.name}" pipeline?`)) return;
    try {
      await api(`/pipeline-list/${pipeline.alias}/`, { method: "DELETE" });
      onChange();
    } catch (err) {
      toast.error(err);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= stages.length) return;
    const reordered = [...stages];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    const numbered = reordered.map((stage, i) => ({ ...stage, order: i + 1 }));
    setStages(numbered);
    try {
      await Promise.all(
        numbered
          .filter((stage) => stages.find((old) => old.alias === stage.alias)?.order !== stage.order)
          .map((stage) => api(`/stage-list/${stage.alias}/`, { method: "PATCH", body: { order: stage.order } })),
      );
    } catch (err) {
      toast.error(err);
      setStages(stages);
    }
  };

  const saveStage = async () => {
    if (!editingStage) return;
    setBusy(true);
    setError(null);
    try {
      const body = { pipeline: pipeline.alias, name: editingStage.name, stage_type: editingStage.stage_type };
      if (editingStage.stage) {
        const saved = await api<PipelineStage>(`/stage-list/${editingStage.stage.alias}/`, { method: "PATCH", body });
        setStages((list) => list.map((s) => (s.alias === saved.alias ? { ...s, ...saved } : s)));
      } else {
        const saved = await api<PipelineStage>("/stage-list/", { method: "POST", body });
        setStages((list) => [...list, saved]);
      }
      setEditingStage(null);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const removeStage = async (stage: PipelineStage) => {
    if (!confirm(`Delete the "${stage.name}" stage?`)) return;
    try {
      await api(`/stage-list/${stage.alias}/`, { method: "DELETE" });
      setStages((list) => list.filter((s) => s.alias !== stage.alias));
    } catch (err) {
      // 409 when candidates are in this stage.
      toast.error(err);
    }
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        {renaming !== null ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              patchPipeline({ name: renaming });
              setRenaming(null);
            }}
          >
            <Input value={renaming} onChange={(e) => setRenaming(e.target.value)} autoFocus />
            <Button type="submit" size="sm">
              Save
            </Button>
          </form>
        ) : (
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">{pipeline.name}</h3>
            {pipeline.is_default && (
              <Badge tone="blue">
                <Star className="mr-1 h-3 w-3" /> Default
              </Badge>
            )}
          </div>
        )}
        <div className="flex gap-1">
          {!pipeline.is_default && (
            <Button variant="ghost" size="sm" onClick={() => patchPipeline({ is_default: true })}>
              Make default
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setRenaming(pipeline.name)}>
            Rename
          </Button>
          <Button variant="ghost" size="sm" onClick={removePipeline} aria-label="Delete pipeline">
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      </div>
      <ol className="divide-y divide-slate-100">
        {stages.map((stage, index) => (
          <li key={stage.alias} className="flex items-center gap-3 px-5 py-2.5">
            <span className="w-5 text-sm text-slate-400">{index + 1}</span>
            <span className="flex-1 text-sm font-medium">{stage.name}</span>
            <StatusBadge value={stage.stage_type}>{label(STAGE_TYPES, stage.stage_type)}</StatusBadge>
            <div className="flex">
              <Button variant="ghost" size="sm" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" aria-label="Move down" disabled={index === stages.length - 1} onClick={() => move(index, 1)}>
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" aria-label="Edit" onClick={() => setEditingStage({ stage, name: stage.name, stage_type: stage.stage_type })}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" aria-label="Delete" disabled={stages.length === 1} onClick={() => removeStage(stage)}>
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <div className="border-t border-slate-100 px-5 py-3">
        <Button variant="ghost" size="sm" onClick={() => setEditingStage({ name: "", stage_type: "screening" })}>
          <Plus className="h-4 w-4" /> Add stage
        </Button>
      </div>

      <Modal
        open={!!editingStage}
        onClose={() => setEditingStage(null)}
        size="sm"
        title={editingStage?.stage ? "Edit stage" : "Add stage"}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditingStage(null)}>
              Cancel
            </Button>
            <Button onClick={saveStage} loading={busy} disabled={!editingStage?.name}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Name" required>
            {(id) => (
              <Input id={id} value={editingStage?.name ?? ""} onChange={(e) => setEditingStage((s) => s && { ...s, name: e.target.value })} />
            )}
          </Field>
          <Field label="Type">
            {(id) => (
              <Select
                id={id}
                options={STAGE_TYPES}
                value={editingStage?.stage_type ?? "screening"}
                onChange={(e) => setEditingStage((s) => s && { ...s, stage_type: e.target.value })}
              />
            )}
          </Field>
          <ErrorBox error={error} />
        </div>
      </Modal>
    </Card>
  );
}
