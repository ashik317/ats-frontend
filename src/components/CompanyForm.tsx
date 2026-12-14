"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { Company } from "@/lib/types";
import {
  BENEFITS,
  COMPANY_SIZES,
  HIRING_STATUSES,
  INDUSTRIES,
  LEGAL_STATUSES,
  REMOTE_OPTIONS,
} from "@/lib/choices";
import { Button, Card, CardHeader, Checkbox, ErrorBox, Field, Input, Select, Textarea } from "./ui";

const TEXT_FIELDS = [
  "company_name",
  "industry",
  "company_size",
  "description",
  "website_url",
  "location",
  "contact_email",
  "contact_phone",
  "hiring_status",
  "remote_option",
  "linkedin_url",
  "twitter_url",
  "facebook_url",
  "instagram_url",
  "youtube_url",
  "tax_id",
  "registration_number",
  "legal_status",
] as const;

type Form = Record<(typeof TEXT_FIELDS)[number], string>;

export function CompanyForm({ company, onSaved }: { company?: Company; onSaved: (company: Company) => void }) {
  const [form, setForm] = useState<Form>(() => {
    const initial = Object.fromEntries(TEXT_FIELDS.map((key) => [key, (company?.[key] as string | null) ?? ""])) as Form;
    if (!company) {
      initial.industry = "IT";
      initial.legal_status = "LLC";
      initial.hiring_status = "hiring";
    }
    return initial;
  });
  const [benefits, setBenefits] = useState<string[]>(company?.benefits_offered ?? []);
  const [logo, setLogo] = useState<File | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = {
        ...Object.fromEntries(TEXT_FIELDS.map((key) => [key, form[key] === "" ? null : form[key]])),
        benefits_offered: benefits,
      };
      let saved = company
        ? await api<Company>(`/company-list/${company.alias}/`, { method: "PATCH", body })
        : await api<Company>("/company-list/", { method: "POST", body });
      if (logo) {
        // The logo goes separately, as multipart form data.
        const data = new FormData();
        data.append("logo", logo);
        saved = await api<Company>(`/company-list/${saved.alias}/`, { method: "PATCH", body: data });
      }
      onSaved(saved);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);
  const text = (key: keyof Form, labelText: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={labelText} error={fieldError(key)} required={props.required}>
      {(id) => <Input id={id} value={form[key]} onChange={set(key)} {...props} />}
    </Field>
  );
  const choice = (key: keyof Form, labelText: string, options: { value: string; label: string }[], placeholder?: string) => (
    <Field label={labelText} error={fieldError(key)}>
      {(id) => <Select id={id} options={options} value={form[key]} onChange={set(key)} placeholder={placeholder} />}
    </Field>
  );

  return (
    <form onSubmit={save} className="space-y-6">
      <Card>
        <CardHeader title="Basics" />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2">{text("company_name", "Company name", { required: true })}</div>
          {choice("industry", "Industry", INDUSTRIES)}
          {choice("company_size", "Size", COMPANY_SIZES, "Not set")}
          {choice("hiring_status", "Hiring status", HIRING_STATUSES, "Not set")}
          {choice("remote_option", "Workplace", REMOTE_OPTIONS, "Not set")}
          <div className="sm:col-span-2">{text("location", "Headquarters", { placeholder: "e.g. Gulshan, Dhaka" })}</div>
          <Field label="About the company" className="sm:col-span-2" error={fieldError("description")}>
            {(id) => <Textarea id={id} rows={5} value={form.description} onChange={set("description")} />}
          </Field>
          <Field label="Logo" hint="PNG or JPG." error={fieldError("logo")}>
            {(id) => (
              <Input
                id={id}
                type="file"
                accept="image/png,image/jpeg"
                className="pt-1.5"
                onChange={(e) => setLogo(e.target.files?.[0] ?? null)}
              />
            )}
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Contact & links" />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          {text("contact_email", "Contact email", { type: "email" })}
          {text("contact_phone", "Contact phone", { type: "tel" })}
          {text("website_url", "Website", { type: "url", placeholder: "https://" })}
          {text("linkedin_url", "LinkedIn", { type: "url", placeholder: "https://" })}
          {text("twitter_url", "X / Twitter", { type: "url", placeholder: "https://" })}
          {text("facebook_url", "Facebook", { type: "url", placeholder: "https://" })}
          {text("instagram_url", "Instagram", { type: "url", placeholder: "https://" })}
          {text("youtube_url", "YouTube", { type: "url", placeholder: "https://" })}
        </div>
      </Card>

      <Card>
        <CardHeader title="Benefits" description="Shown to candidates." />
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((benefit) => (
            <Checkbox
              key={benefit.value}
              label={benefit.label}
              checked={benefits.includes(benefit.value)}
              onChange={(checked) =>
                setBenefits((list) => (checked ? [...list, benefit.value] : list.filter((item) => item !== benefit.value)))
              }
            />
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="Legal" />
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          {choice("legal_status", "Legal status", LEGAL_STATUSES)}
          {text("registration_number", "Registration number")}
          {text("tax_id", "Tax ID")}
        </div>
      </Card>

      <ErrorBox error={error} />
      <div className="flex justify-end">
        <Button type="submit" size="lg" loading={busy}>
          {company ? "Save company" : "Create company"}
        </Button>
      </div>
    </form>
  );
}
