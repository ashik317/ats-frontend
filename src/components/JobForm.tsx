"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { api, ApiError, fetchAll } from "@/lib/api";
import { useLoader, useManagedCompanies } from "@/lib/hooks";
import type { Department, Job, Pipeline } from "@/lib/types";
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, JOB_STATUSES, REMOTE_OPTIONS } from "@/lib/choices";
import { Badge, Button, Card, CardHeader, ErrorBox, Field, Input, Select, Textarea } from "./ui";

export function JobForm({
  job,
  defaultCompany,
  onSaved,
}: {
  job?: Job;
  defaultCompany?: string;
  onSaved: (job: Job) => void;
}) {
  const companies = useManagedCompanies();
  const [form, setForm] = useState({
    company: job?.company ?? defaultCompany ?? "",
    title: job?.title ?? "",
    department: job?.department ? String(job.department) : "",
    pipeline: job?.pipeline ?? "",
    description: job?.description ?? "",
    requirements: job?.requirements ?? "",
    location: job?.location ?? "",
    employment_type: job?.employment_type ?? "full_time",
    experience_level: job?.experience_level ?? "mid",
    remote_option: job?.remote_option ?? "on_site",
    salary_min: job?.salary_min != null ? String(job.salary_min) : "",
    salary_max: job?.salary_max != null ? String(job.salary_max) : "",
    currency: job?.currency ?? "BDT",
    vacancies: String(job?.vacancies ?? 1),
    status: job?.status ?? "draft",
    deadline: job?.deadline ?? "",
  });
  const [skills, setSkills] = useState<string[]>(job?.skills ?? []);
  const [skillInput, setSkillInput] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const company = form.company || companies.data?.[0]?.alias || "";
  const departments = useLoader(
    () => (company ? fetchAll<Department>("/department-list/", { company__alias: company }) : Promise.resolve([])),
    [company],
  );
  const pipelines = useLoader(
    () => (company ? fetchAll<Pipeline>("/pipeline-list/", { company__alias: company }) : Promise.resolve([])),
    [company],
  );

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const addSkill = () => {
    const parts = skillInput
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .filter((part) => !skills.some((skill) => skill.toLowerCase() === part.toLowerCase()));
    if (parts.length) setSkills([...skills, ...parts]);
    setSkillInput("");
  };

  const formRef = useRef<HTMLFormElement>(null);

  const save = async (status = form.status) => {
    setBusy(true);
    setError(null);
    const body: Record<string, unknown> = {
      ...form,
      status,
      company,
      department: form.department ? Number(form.department) : null,
      salary_min: form.salary_min === "" ? null : Number(form.salary_min),
      salary_max: form.salary_max === "" ? null : Number(form.salary_max),
      vacancies: Number(form.vacancies) || 1,
      deadline: form.deadline || null,
      skills: skillInput.trim() ? [...skills, skillInput.trim()] : skills,
    };
    // Leave the pipeline out to use the company's default one.
    if (!form.pipeline) delete body.pipeline;
    try {
      const saved = job
        ? await api<Job>(`/job-list/${job.alias}/`, { method: "PATCH", body })
        : await api<Job>("/job-list/", { method: "POST", body });
      onSaved(saved);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="space-y-6"
    >
      <Card>
        <CardHeader title="The role" />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Company" required error={fieldError("company")}>
            {(id) => (
              <Select
                id={id}
                value={company}
                disabled={!!job}
                onChange={(e) => setForm({ ...form, company: e.target.value, department: "", pipeline: "" })}
                options={(companies.data ?? []).map((item) => ({ value: item.alias, label: item.company_name || "Unnamed" }))}
                placeholder={companies.loading ? "Loading…" : "Choose a company"}
              />
            )}
          </Field>
          <Field label="Job title" required error={fieldError("title")}>
            {(id) => <Input id={id} required placeholder="e.g. Senior Backend Engineer" value={form.title} onChange={set("title")} />}
          </Field>
          <Field label="Department" error={fieldError("department")} hint="Add departments on the company page.">
            {(id) => (
              <Select
                id={id}
                value={form.department}
                onChange={set("department")}
                placeholder="None"
                options={(departments.data ?? []).map((item) => ({ value: String(item.id), label: item.name }))}
              />
            )}
          </Field>
          <Field
            label="Hiring pipeline"
            error={fieldError("pipeline")}
            hint={job ? "Can't change once people have applied." : "Leave empty to use the default pipeline."}
          >
            {(id) => (
              <Select
                id={id}
                value={form.pipeline}
                onChange={set("pipeline")}
                placeholder={job ? undefined : "Default pipeline"}
                options={(pipelines.data ?? []).map((item) => ({ value: item.alias, label: item.name + (item.is_default ? " (default)" : "") }))}
              />
            )}
          </Field>
          <Field label="Description" required className="sm:col-span-2" error={fieldError("description")}>
            {(id) => <Textarea id={id} rows={8} required value={form.description} onChange={set("description")} />}
          </Field>
          <Field label="Requirements" className="sm:col-span-2" error={fieldError("requirements")}>
            {(id) => <Textarea id={id} rows={5} value={form.requirements} onChange={set("requirements")} />}
          </Field>
          <Field label="Skills" className="sm:col-span-2" hint="Press Enter or comma to add. Candidates can filter by skill." error={fieldError("skills")}>
            {(id) => (
              <div>
                <Input
                  id={id}
                  value={skillInput}
                  placeholder="e.g. Python, Django"
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  onBlur={addSkill}
                />
                {skills.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {skills.map((skill) => (
                      <Badge key={skill} tone="purple">
                        {skill}
                        <button type="button" onClick={() => setSkills(skills.filter((s) => s !== skill))} className="ml-1" aria-label={`Remove ${skill}`}>
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Details" />
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          <Field label="Job type">{(id) => <Select id={id} options={EMPLOYMENT_TYPES} value={form.employment_type} onChange={set("employment_type")} />}</Field>
          <Field label="Experience">{(id) => <Select id={id} options={EXPERIENCE_LEVELS} value={form.experience_level} onChange={set("experience_level")} />}</Field>
          <Field label="Workplace">{(id) => <Select id={id} options={REMOTE_OPTIONS} value={form.remote_option} onChange={set("remote_option")} />}</Field>
          <Field label="Location" error={fieldError("location")}>
            {(id) => <Input id={id} placeholder="e.g. Dhaka, Bangladesh" value={form.location} onChange={set("location")} />}
          </Field>
          <Field label="Vacancies" error={fieldError("vacancies")}>
            {(id) => <Input id={id} type="number" min={1} value={form.vacancies} onChange={set("vacancies")} />}
          </Field>
          <Field label="Application deadline" error={fieldError("deadline")} hint="Closes automatically after this day.">
            {(id) => <Input id={id} type="date" value={form.deadline} onChange={set("deadline")} />}
          </Field>
          <Field label="Salary from" error={fieldError("salary_min")}>
            {(id) => <Input id={id} type="number" min={0} value={form.salary_min} onChange={set("salary_min")} />}
          </Field>
          <Field label="Salary to" error={fieldError("salary_max")}>
            {(id) => <Input id={id} type="number" min={0} value={form.salary_max} onChange={set("salary_max")} />}
          </Field>
          <Field label="Currency" error={fieldError("currency")}>
            {(id) => <Input id={id} maxLength={3} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />}
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Publishing" description="Only open jobs appear on the job board and accept applications." />
        <div className="p-5 sm:w-72">
          <Select options={JOB_STATUSES} value={form.status} onChange={set("status")} />
        </div>
      </Card>

      <ErrorBox error={error} />
      <div className="flex justify-end gap-2">
        {!job && form.status === "draft" && (
          <Button type="submit" variant="outline" size="lg" loading={busy}>
            Save draft
          </Button>
        )}
        <Button
          type={!job && form.status === "draft" ? "button" : "submit"}
          size="lg"
          loading={busy}
          onClick={
            !job && form.status === "draft"
              ? () => {
                  if (!formRef.current?.reportValidity()) return;
                  setForm((current) => ({ ...current, status: "open" }));
                  save("open");
                }
              : undefined
          }
        >
          {job ? "Save job" : "Publish job"}
        </Button>
      </div>
    </form>
  );
}
