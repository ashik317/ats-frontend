"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Briefcase, Building2, CalendarClock, CheckCircle2, Clock, Globe, MapPin, Users, Wallet } from "lucide-react";
import { api, fetchAll } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi, useLoader } from "@/lib/hooks";
import type { Application, CandidateFile, Company, Job, Paginated } from "@/lib/types";
import { APPLICATION_SOURCES, EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, INDUSTRIES, REMOTE_OPTIONS, label } from "@/lib/choices";
import { formatDate, formatSalary, timeAgo } from "@/lib/format";
import { FileUpload } from "@/components/FileUpload";
import { useToast } from "@/components/toast";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  ErrorBox,
  Field,
  Loading,
  Modal,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui";

export default function JobDetailPage() {
  const { alias } = useParams<{ alias: string }>();
  const { user, isCandidate, isStaff } = useAuth();
  const { data: job, loading, error } = useApi<Job>(`/job-list/${alias}/`);
  // Company details need a login in the API, so guests see the job only.
  const { data: company } = useApi<Company>(job && user ? `/company-list/${job.company}/` : null);
  const mine = useApi<Paginated<Application>>(isCandidate ? `/application-list/?job__alias=${alias}` : null);
  const [applyOpen, setApplyOpen] = useState(false);

  if (loading) return <Loading />;
  if (error || !job)
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorBox error={error || "This job was not found or is no longer open."} />
        <ButtonLink href="/jobs" variant="outline" className="mt-4">
          Back to jobs
        </ButtonLink>
      </div>
    );

  const existing = mine.data?.results[0];
  const salary = formatSalary(job);

  const applyBox = (() => {
    if (existing)
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-5 w-5" /> You applied {timeAgo(existing.created_at)}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            Status: <StatusBadge value={existing.status} />
          </div>
          <ButtonLink href={`/applications/${existing.alias}`} variant="outline" className="w-full">
            View application
          </ButtonLink>
        </div>
      );
    if (!job.is_accepting)
      return <p className="text-sm text-slate-600">This job is not accepting applications.</p>;
    if (!user)
      return (
        <div className="space-y-2">
          <ButtonLink href={`/login?next=/jobs/${job.alias}`} className="w-full">
            Log in to apply
          </ButtonLink>
          <ButtonLink href={`/register?next=/jobs/${job.alias}`} variant="outline" className="w-full">
            Create an account
          </ButtonLink>
        </div>
      );
    if (isStaff)
      return (
        <div className="space-y-2">
          <p className="text-sm text-slate-600">Only candidate accounts can apply.</p>
          <ButtonLink href={`/manage-jobs/${job.alias}`} variant="outline" className="w-full">
            Open in dashboard
          </ButtonLink>
        </div>
      );
    return (
      <Button className="w-full" size="lg" onClick={() => setApplyOpen(true)}>
        Apply now
      </Button>
    );
  })();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/jobs" className="text-sm text-slate-500 hover:text-slate-900">
        ← All jobs
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                <Building2 className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight">{job.title}</h1>
                <p className="text-slate-600">{job.company_name}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
                  {job.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4" /> {job.location}
                    </span>
                  )}
                  {salary && (
                    <span className="inline-flex items-center gap-1.5">
                      <Wallet className="h-4 w-4" /> {salary}
                    </span>
                  )}
                  {job.published_at && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4" /> Posted {timeAgo(job.published_at)}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Badge tone="blue">{label(EMPLOYMENT_TYPES, job.employment_type)}</Badge>
                  <Badge>{label(REMOTE_OPTIONS, job.remote_option)}</Badge>
                  <Badge>{label(EXPERIENCE_LEVELS, job.experience_level)} level</Badge>
                  {!job.is_accepting && <StatusBadge value={job.status} />}
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="mb-3 text-lg font-semibold">About the role</h2>
            <div className="prose-text text-sm text-slate-700">{job.description}</div>
            {job.requirements && (
              <>
                <h2 className="mb-3 mt-8 text-lg font-semibold">Requirements</h2>
                <div className="prose-text text-sm text-slate-700">{job.requirements}</div>
              </>
            )}
            {job.skills.length > 0 && (
              <>
                <h2 className="mb-3 mt-8 text-lg font-semibold">Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((skill) => (
                    <Badge key={skill} tone="purple">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </>
            )}
          </Card>

          {company && (
            <Card className="p-6">
              <h2 className="mb-3 text-lg font-semibold">About {company.company_name}</h2>
              {company.description && <p className="prose-text mb-4 text-sm text-slate-700">{company.description}</p>}
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4" /> {label(INDUSTRIES, company.industry)}
                </span>
                {company.company_size && (
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4" /> {company.company_size} employees
                  </span>
                )}
                {company.website_url && (
                  <a
                    href={company.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-brand-700 hover:underline"
                  >
                    <Globe className="h-4 w-4" /> Website
                  </a>
                )}
              </div>
            </Card>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">{applyBox}</Card>
          <Card className="p-5 text-sm">
            <dl className="space-y-3">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Vacancies</dt>
                <dd className="font-medium">{job.vacancies}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Deadline</dt>
                <dd className="inline-flex items-center gap-1 font-medium">
                  <CalendarClock className="h-4 w-4 text-slate-400" />
                  {job.deadline ? formatDate(job.deadline) : "Open until filled"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Workplace</dt>
                <dd className="font-medium">{label(REMOTE_OPTIONS, job.remote_option)}</dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>

      {applyOpen && (
        <ApplyModal
          job={job}
          onClose={() => setApplyOpen(false)}
          onApplied={() => {
            setApplyOpen(false);
            mine.reload();
          }}
        />
      )}
    </div>
  );
}

function ApplyModal({ job, onClose, onApplied }: { job: Job; onClose: () => void; onApplied: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const resumes = useLoader(() => fetchAll<CandidateFile>("/file-list/", { file_type: "resume" }), []);
  const [resume, setResume] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [source, setSource] = useState("portal");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const files = resumes.data ?? [];
  const selected = resume || files[0]?.alias || "";

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const created = await api<Application>("/application-list/", {
        method: "POST",
        body: { job: job.alias, resume: selected, cover_letter: coverLetter, source },
      });
      toast.success("Application sent. Good luck!");
      onApplied();
      router.push(`/applications/${created.alias}`);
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
      title={`Apply for ${job.title}`}
      description={job.company_name ?? undefined}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy} disabled={!selected}>
            Submit application
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {resumes.loading ? (
          <Loading />
        ) : files.length && !uploading ? (
          <Field label="Resume" required>
            {(id) => (
              <div className="space-y-2">
                <Select
                  id={id}
                  value={selected}
                  onChange={(e) => setResume(e.target.value)}
                  options={files.map((file) => ({ value: file.alias, label: file.original_name }))}
                />
                <button className="text-xs font-medium text-brand-700 hover:underline" onClick={() => setUploading(true)}>
                  Upload a new resume
                </button>
              </div>
            )}
          </Field>
        ) : (
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Upload your resume</p>
            <FileUpload
              fixedType="resume"
              onUploaded={(file) => {
                resumes.setData([file, ...files]);
                setResume(file.alias);
                setUploading(false);
              }}
            />
          </div>
        )}
        <Field label="Cover letter" hint="Optional. Tell them why you're a good fit.">
          {(id) => (
            <Textarea id={id} rows={6} value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} />
          )}
        </Field>
        <Field label="Where did you hear about this job?">
          {(id) => <Select id={id} options={APPLICATION_SOURCES} value={source} onChange={(e) => setSource(e.target.value)} />}
        </Field>
        <ErrorBox error={error} />
      </div>
    </Modal>
  );
}
