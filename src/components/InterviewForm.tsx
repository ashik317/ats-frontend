"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { Interview, UserRef } from "@/lib/types";
import { INTERVIEW_STATUSES, INTERVIEW_TYPES } from "@/lib/choices";
import { fromLocalInput, fullName, toLocalInput } from "@/lib/format";
import { Button, Checkbox, ErrorBox, Field, Input, Modal, Select, Textarea } from "./ui";

/** Schedule or edit an interview. `companyAlias` lists who can interview. */
export function InterviewForm({
  applicationAlias,
  companyAlias,
  interview,
  onClose,
  onSaved,
}: {
  applicationAlias: string;
  companyAlias: string | null;
  interview?: Interview;
  onClose: () => void;
  onSaved: (interview: Interview) => void;
}) {
  const members = useApi<UserRef[]>(companyAlias ? `/company-list/${companyAlias}/members/` : null);
  const [form, setForm] = useState({
    title: interview?.title ?? "Interview",
    interview_type: interview?.interview_type ?? "video",
    scheduled_at: toLocalInput(interview?.scheduled_at),
    duration_minutes: String(interview?.duration_minutes ?? 60),
    location: interview?.location ?? "",
    meeting_link: interview?.meeting_link ?? "",
    status: interview?.status ?? "scheduled",
    notes: interview?.notes ?? "",
  });
  const [interviewers, setInterviewers] = useState<string[]>(interview?.interviewers ?? []);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const toggle = (alias: string, checked: boolean) =>
    setInterviewers((list) => (checked ? [...list, alias] : list.filter((item) => item !== alias)));

  const save = async () => {
    setBusy(true);
    setError(null);
    const body = {
      ...form,
      application: applicationAlias,
      scheduled_at: fromLocalInput(form.scheduled_at),
      duration_minutes: Number(form.duration_minutes),
      interviewers,
    };
    try {
      const saved = interview
        ? await api<Interview>(`/interview-list/${interview.alias}/`, { method: "PATCH", body })
        : await api<Interview>("/interview-list/", { method: "POST", body });
      onSaved(saved);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={interview ? "Edit interview" : "Schedule interview"}
      description="The candidate and interviewers are notified by email and in the app."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy} disabled={!form.scheduled_at || !form.title}>
            {interview ? "Save changes" : "Schedule"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" required className="sm:col-span-2" error={fieldError("title")}>
          {(id) => <Input id={id} value={form.title} onChange={set("title")} />}
        </Field>
        <Field label="Type">
          {(id) => <Select id={id} options={INTERVIEW_TYPES} value={form.interview_type} onChange={set("interview_type")} />}
        </Field>
        {interview && (
          <Field label="Status">
            {(id) => <Select id={id} options={INTERVIEW_STATUSES} value={form.status} onChange={set("status")} />}
          </Field>
        )}
        <Field label="Date and time" required error={fieldError("scheduled_at")}>
          {(id) => <Input id={id} type="datetime-local" value={form.scheduled_at} onChange={set("scheduled_at")} />}
        </Field>
        <Field label="Duration (minutes)" error={fieldError("duration_minutes")}>
          {(id) => <Input id={id} type="number" min={5} max={480} step={5} value={form.duration_minutes} onChange={set("duration_minutes")} />}
        </Field>
        <Field label="Meeting link" error={fieldError("meeting_link")}>
          {(id) => <Input id={id} type="url" placeholder="https://meet.example.com/…" value={form.meeting_link} onChange={set("meeting_link")} />}
        </Field>
        <Field label="Location" error={fieldError("location")}>
          {(id) => <Input id={id} placeholder="Office address or room" value={form.location} onChange={set("location")} />}
        </Field>
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-sm font-medium text-slate-700">Interviewers</p>
          {members.data?.length ? (
            <div className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-2">
              {members.data.map((member) => (
                <Checkbox
                  key={member.alias}
                  label={fullName(member)}
                  checked={interviewers.includes(member.alias)}
                  onChange={(checked) => toggle(member.alias, checked)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">{members.loading ? "Loading team…" : "No team members found."}</p>
          )}
          {fieldError("interviewers") && <p className="mt-1 text-xs text-red-600">{fieldError("interviewers")}</p>}
        </div>
        <Field label="Internal notes" hint="Not shown to the candidate." className="sm:col-span-2">
          {(id) => <Textarea id={id} rows={3} value={form.notes} onChange={set("notes")} />}
        </Field>
      </div>
      <ErrorBox error={error} className="mt-4" />
    </Modal>
  );
}
