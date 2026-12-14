"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BarChart3, ExternalLink, GripVertical, Pencil, Search, Users } from "lucide-react";
import { api, fetchAll } from "@/lib/api";
import { useApi, useLoader } from "@/lib/hooks";
import type { Application, Job, JobFunnel, Pipeline } from "@/lib/types";
import { JOB_STATUSES, STAGE_TYPES, label } from "@/lib/choices";
import { formatDate, fullName, initials, timeAgo } from "@/lib/format";
import { StaffOnly } from "@/components/AppShell";
import { useToast } from "@/components/toast";
import {
  Avatar,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  cn,
  ErrorBox,
  Loading,
  PageHeader,
  Select,
  StatusBadge,
  Tabs,
} from "@/components/ui";

type Show = "open" | "rejected" | "withdrawn" | "all";

export default function JobBoardPage() {
  const { alias } = useParams<{ alias: string }>();
  const toast = useToast();
  const job = useApi<Job>(`/job-list/${alias}/`);
  const pipeline = useApi<Pipeline>(job.data ? `/pipeline-list/${job.data.pipeline}/` : null);
  const applications = useLoader(() => fetchAll<Application>("/application-list/", { job__alias: alias, ordering: "created_at" }), [alias]);
  const funnel = useApi<JobFunnel>(`/report/job/${alias}/funnel/`);

  const [show, setShow] = useState<Show>("open");
  const [search, setSearch] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [showFunnel, setShowFunnel] = useState(false);

  const all = useMemo(() => applications.data ?? [], [applications.data]);
  const counts = useMemo(
    () => ({
      open: all.filter((a) => a.status === "active" || a.status === "hired").length,
      rejected: all.filter((a) => a.status === "rejected").length,
      withdrawn: all.filter((a) => a.status === "withdrawn").length,
      all: all.length,
    }),
    [all],
  );

  const visible = all.filter((application) => {
    if (show === "open" && !["active", "hired"].includes(application.status)) return false;
    if (show === "rejected" && application.status !== "rejected") return false;
    if (show === "withdrawn" && application.status !== "withdrawn") return false;
    if (search) {
      const text = `${fullName(application.candidate)} ${application.candidate.email}`.toLowerCase();
      if (!text.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  const moveTo = async (application: Application, stageAlias: string) => {
    if (application.stage.alias === stageAlias && application.status !== "rejected") return;
    if (application.status === "withdrawn") {
      toast.error("The candidate withdrew this application.");
      return;
    }
    const previous = applications.data;
    const stage = pipeline.data?.stages.find((item) => item.alias === stageAlias);
    // Move the card at once; put it back if the API says no.
    applications.setData((list) =>
      list?.map((item) => (item.alias === application.alias && stage ? { ...item, stage, status: stage.stage_type === "hired" ? "hired" : "active" } : item)),
    );
    try {
      const updated = await api<Application>(`/application-list/${application.alias}/move/`, {
        method: "POST",
        body: { stage: stageAlias },
      });
      applications.setData((list) => list?.map((item) => (item.alias === updated.alias ? updated : item)));
      funnel.reload();
      toast.success(`${fullName(application.candidate)} moved to ${stage?.name ?? "the new stage"}.`);
    } catch (err) {
      applications.setData(previous);
      toast.error(err);
    }
  };

  const setStatus = async (status: string) => {
    try {
      job.setData(await api<Job>(`/job-list/${alias}/`, { method: "PATCH", body: { status } }));
      toast.success(`Job is now ${label(JOB_STATUSES, status).toLowerCase()}.`);
    } catch (err) {
      toast.error(err);
    }
  };

  if (job.loading) return <Loading />;
  if (job.error || !job.data) return <ErrorBox error={job.error || "Job not found."} />;

  const stages = pipeline.data?.stages ?? [];

  return (
    <StaffOnly>
      <PageHeader
        back={{ href: `/manage-jobs?company=${job.data.company}`, label: "Jobs" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {job.data.title} <StatusBadge value={job.data.status} />
          </span>
        }
        description={`${job.data.company_name} · ${pipeline.data?.name ?? ""} pipeline${job.data.deadline ? ` · Closes ${formatDate(job.data.deadline)}` : ""}`}
        action={
          <>
            <Select className="w-36" aria-label="Job status" value={job.data.status} onChange={(e) => setStatus(e.target.value)} options={JOB_STATUSES} />
            <Button variant="outline" onClick={() => setShowFunnel((v) => !v)}>
              <BarChart3 className="h-4 w-4" /> Funnel
            </Button>
            <ButtonLink href={`/manage-jobs/${alias}/edit`} variant="outline">
              <Pencil className="h-4 w-4" /> Edit
            </ButtonLink>
            {job.data.is_accepting && (
              <ButtonLink href={`/jobs/${alias}`} variant="outline">
                <ExternalLink className="h-4 w-4" />
              </ButtonLink>
            )}
          </>
        }
      />

      {showFunnel && funnel.data && (
        <Card className="mb-6">
          <CardHeader title="Hiring funnel" description={`${funnel.data.applications} applications in total`} />
          <div className="space-y-3 p-5">
            {funnel.data.stages.map((stage) => {
              const width = funnel.data!.applications ? (stage.reached / funnel.data!.applications) * 100 : 0;
              return (
                <div key={stage.alias} className="grid grid-cols-[120px_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[160px_1fr_auto]">
                  <span className="truncate text-slate-700">{stage.name}</span>
                  <div className="h-6 overflow-hidden rounded bg-slate-100">
                    <div className="flex h-full items-center rounded bg-brand-500 px-2 text-xs font-medium text-white" style={{ width: `${Math.max(width, 3)}%` }}>
                      {stage.reached}
                    </div>
                  </div>
                  <span className="whitespace-nowrap text-xs text-slate-500">
                    {stage.current} now · {stage.dropped} dropped
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="-mb-5 min-w-0 flex-1">
          <Tabs<Show>
            value={show}
            onChange={setShow}
            tabs={[
              { value: "open", label: "In process", count: counts.open },
              { value: "rejected", label: "Rejected", count: counts.rejected },
              { value: "withdrawn", label: "Withdrawn", count: counts.withdrawn },
              { value: "all", label: "All", count: counts.all },
            ]}
          />
        </div>
        <label className="flex w-full items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 shadow-sm sm:w-64">
          <Search className="h-4 w-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a candidate" className="h-9 w-full bg-transparent text-sm outline-none" />
        </label>
      </div>

      {applications.loading || pipeline.loading ? (
        <Loading />
      ) : applications.error ? (
        <ErrorBox error={applications.error} />
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
          <div className="flex min-w-max gap-4">
            {stages.map((stage) => {
              const cards = visible.filter((application) => application.stage.alias === stage.alias);
              return (
                <div
                  key={stage.alias}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOver(stage.alias);
                  }}
                  onDragLeave={() => setOver((current) => (current === stage.alias ? null : current))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOver(null);
                    const application = all.find((item) => item.alias === dragging);
                    if (application) moveTo(application, stage.alias);
                    setDragging(null);
                  }}
                  className={cn(
                    "flex w-72 shrink-0 flex-col rounded-xl border bg-slate-100/70 transition",
                    over === stage.alias ? "border-brand-400 bg-brand-50" : "border-transparent",
                  )}
                >
                  <div className="flex items-center justify-between px-3 pb-2 pt-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{stage.name}</p>
                      <p className="text-xs text-slate-500">{label(STAGE_TYPES, stage.stage_type)}</p>
                    </div>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600 shadow-sm">{cards.length}</span>
                  </div>
                  <div className="flex min-h-32 flex-1 flex-col gap-2 p-2">
                    {cards.map((application) => (
                      <div
                        key={application.alias}
                        draggable={application.status !== "withdrawn"}
                        onDragStart={(e) => {
                          setDragging(application.alias);
                          e.dataTransfer.effectAllowed = "move";
                        }}
                        onDragEnd={() => setDragging(null)}
                        className={cn(
                          "group rounded-lg border border-slate-200 bg-white p-3 shadow-sm",
                          application.status !== "withdrawn" && "cursor-grab active:cursor-grabbing",
                          dragging === application.alias && "opacity-50",
                        )}
                      >
                        <div className="flex items-start gap-2">
                          <Avatar text={initials(application.candidate)} size="sm" />
                          <div className="min-w-0 flex-1">
                            <Link href={`/applications/${application.alias}`} className="block truncate text-sm font-medium text-slate-900 hover:text-brand-700">
                              {fullName(application.candidate)}
                            </Link>
                            <p className="truncate text-xs text-slate-500">{application.candidate.email}</p>
                          </div>
                          <GripVertical className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-400" />
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-400">{timeAgo(application.created_at)}</span>
                          {application.status !== "active" && <StatusBadge value={application.status} />}
                        </div>
                        {application.status !== "withdrawn" && (
                          <select
                            aria-label="Move to stage"
                            value=""
                            onChange={(e) => e.target.value && moveTo(application, e.target.value)}
                            className="mt-2 w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600"
                          >
                            <option value="">Move to…</option>
                            {stages
                              .filter((item) => item.alias !== stage.alias || application.status === "rejected")
                              .map((item) => (
                                <option key={item.alias} value={item.alias}>
                                  {item.name}
                                </option>
                              ))}
                          </select>
                        )}
                      </div>
                    ))}
                    {!cards.length && <p className="py-6 text-center text-xs text-slate-400">Drop candidates here</p>}
                  </div>
                </div>
              );
            })}
          </div>
          {!all.length && (
            <Card className="mt-4 p-8 text-center">
              <Users className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 font-medium">No applications yet</p>
              <p className="text-sm text-slate-500">
                {job.data.status === "open" ? "Share the job link to get applicants." : "Set the job to Open so candidates can apply."}
              </p>
            </Card>
          )}
        </div>
      )}
    </StaffOnly>
  );
}
