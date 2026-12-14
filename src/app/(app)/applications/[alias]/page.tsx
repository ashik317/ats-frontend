"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  CalendarPlus,
  Download,
  ExternalLink,
  FileText,
  History,
  Mail,
  Phone,
  Plus,
  Star,
  Undo2,
  Video,
  XCircle,
} from "lucide-react";
import { api, downloadFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import type { Application, ApplicationEvent, Interview, Job, Paginated, Pipeline, Scorecard } from "@/lib/types";
import { APPLICATION_SOURCES, INTERVIEW_TYPES, RECOMMENDATIONS, label } from "@/lib/choices";
import { formatDate, formatDateTime, formatSize, fullName, initials, timeAgo } from "@/lib/format";
import { InterviewForm } from "@/components/InterviewForm";
import { ScorecardForm, StarRating } from "@/components/ScorecardForm";
import { useToast } from "@/components/toast";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  cn,
  EmptyState,
  ErrorBox,
  Field,
  Loading,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
} from "@/components/ui";

export default function ApplicationDetailPage() {
  const { alias } = useParams<{ alias: string }>();
  const { isStaff } = useAuth();
  const application = useApi<Application>(`/application-list/${alias}/`);

  if (application.loading && !application.data) return <Loading />;
  if (application.error || !application.data)
    return (
      <>
        <PageHeader title="Application" back={{ href: "/applications", label: "Applications" }} />
        <ErrorBox error={application.error || "Application not found."} />
      </>
    );

  return isStaff ? (
    <StaffView application={application.data} onChange={application.setData} />
  ) : (
    <CandidateView application={application.data} onChange={application.setData} />
  );
}

function ResumeButton({ application }: { application: Application }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const file = application.resume_file;
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await downloadFile(file.download_url, file.original_name);
        } catch (err) {
          toast.error(err);
        } finally {
          setBusy(false);
        }
      }}
      className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-3 text-left hover:border-brand-300 hover:bg-brand-50/30"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-600">
        <FileText className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-900">{file.original_name}</span>
        <span className="block text-xs text-slate-500">{formatSize(file.size)}</span>
      </span>
      <Download className="h-4 w-4 text-slate-400" />
    </button>
  );
}

function InterviewRow({ interview, onEdit }: { interview: Interview; onEdit?: () => void }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-slate-900">{interview.title}</p>
          <StatusBadge value={interview.status} />
        </div>
        <p className="mt-0.5 text-sm text-slate-600">
          {label(INTERVIEW_TYPES, interview.interview_type)} · {formatDateTime(interview.scheduled_at)} ·{" "}
          {interview.duration_minutes} min
        </p>
        {interview.location && <p className="text-sm text-slate-500">{interview.location}</p>}
        {interview.meeting_link && (
          <a href={interview.meeting_link} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
            <Video className="h-4 w-4" /> Join meeting
          </a>
        )}
        {interview.notes && <p className="mt-2 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-900">{interview.notes}</p>}
      </div>
      {onEdit && (
        <Button variant="outline" size="sm" onClick={onEdit}>
          Edit
        </Button>
      )}
    </li>
  );
}

/* ------------------------------ Candidate ------------------------------ */

function CandidateView({ application, onChange }: { application: Application; onChange: (a: Application) => void }) {
  const toast = useToast();
  const interviews = useApi<Paginated<Interview>>(`/interview-list/?application=${application.alias}&ordering=scheduled_at`);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const withdraw = async () => {
    setBusy(true);
    try {
      onChange(await api<Application>(`/application-list/${application.alias}/withdraw/`, { method: "POST" }));
      toast.success("Application withdrawn.");
      setConfirm(false);
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        back={{ href: "/applications", label: "My applications" }}
        title={application.job_title}
        description={`${application.company_name} · Applied ${formatDate(application.created_at)}`}
        action={
          <>
            <ButtonLink href={`/jobs/${application.job}`} variant="outline">
              View job <ExternalLink className="h-4 w-4" />
            </ButtonLink>
            {application.status === "active" && (
              <Button variant="danger" onClick={() => setConfirm(true)}>
                <Undo2 className="h-4 w-4" /> Withdraw
              </Button>
            )}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Status</p>
                <div className="mt-1">
                  <StatusBadge value={application.status} />
                </div>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Current stage</p>
                <p className="mt-1 font-medium">{application.stage.name}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Last update</p>
                <p className="mt-1 text-sm">{timeAgo(application.updated_at)}</p>
              </div>
            </div>
            {application.status === "rejected" && (
              <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                The company decided not to move forward with this application. Don&apos;t give up — there are more roles
                waiting.
              </p>
            )}
            {application.status === "hired" && (
              <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Congratulations, you got the job! 🎉</p>
            )}
          </Card>

          <Card>
            <CardHeader title="Interviews" />
            {interviews.loading ? (
              <Loading />
            ) : interviews.data?.results.length ? (
              <ul className="divide-y divide-slate-100">
                {interviews.data.results.map((interview) => (
                  <InterviewRow key={interview.alias} interview={interview} />
                ))}
              </ul>
            ) : (
              <EmptyState title="No interviews yet" description="If the company invites you, it will show up here." />
            )}
          </Card>

          {application.cover_letter && (
            <Card className="p-5">
              <h2 className="mb-2 font-semibold">Your cover letter</h2>
              <p className="prose-text text-sm text-slate-700">{application.cover_letter}</p>
            </Card>
          )}
        </div>
        <aside>
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold">Resume you sent</h2>
            <ResumeButton application={application} />
          </Card>
        </aside>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title="Withdraw this application?"
        description="The company will be told. You can't undo this or apply to the same job again."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Keep it
            </Button>
            <Button variant="danger" onClick={withdraw} loading={busy}>
              Withdraw
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          {application.job_title} at {application.company_name}
        </p>
      </Modal>
    </>
  );
}

/* ------------------------------ Staff ------------------------------ */

type Tab = "overview" | "interviews" | "scorecards" | "history";

function StaffView({ application, onChange }: { application: Application; onChange: (a: Application) => void }) {
  const toast = useToast();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const job = useApi<Job>(`/job-list/${application.job}/`);
  const pipeline = useApi<Pipeline>(job.data ? `/pipeline-list/${job.data.pipeline}/` : null);
  const history = useApi<Paginated<ApplicationEvent>>(`/application-list/${application.alias}/history/`);
  const interviews = useApi<Paginated<Interview>>(`/interview-list/?application=${application.alias}&ordering=scheduled_at`);
  const scorecards = useApi<Paginated<Scorecard>>(`/scorecard-list/?application__alias=${application.alias}`);

  const [action, setAction] = useState<null | "move" | "reject">(null);
  const [stage, setStage] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [interviewForm, setInterviewForm] = useState<{ interview?: Interview } | null>(null);
  const [scorecardForm, setScorecardForm] = useState<{ scorecard?: Scorecard } | null>(null);

  const stages = pipeline.data?.stages ?? [];
  const currentIndex = stages.findIndex((item) => item.alias === application.stage.alias);
  const nextStage = stages[currentIndex + 1];
  const closed = application.status === "withdrawn";

  const openMove = (target?: string) => {
    setStage(target ?? nextStage?.alias ?? "");
    setNote("");
    setAction("move");
  };

  const run = async () => {
    setBusy(true);
    try {
      const path = `/application-list/${application.alias}/${action}/`;
      const body = action === "move" ? { stage, note } : { note };
      onChange(await api<Application>(path, { method: "POST", body }));
      toast.success(action === "move" ? "Candidate moved." : "Application rejected.");
      setAction(null);
      history.reload();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  const avgScore = (() => {
    const scores = (scorecards.data?.results ?? []).map((item) => item.average_score).filter((n): n is number => n != null);
    return scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : null;
  })();

  const candidate = application.candidate;

  return (
    <>
      <PageHeader
        back={{ href: job.data ? `/manage-jobs/${job.data.alias}` : "/applications", label: job.data ? `${job.data.title} board` : "Applications" }}
        title={
          <span className="flex items-center gap-3">
            <Avatar text={initials(candidate)} />
            {fullName(candidate)}
          </span>
        }
        description={`${application.job_title} · ${application.company_name}`}
        action={
          <>
            {application.status === "active" && (
              <Button variant="outline" onClick={() => setAction("reject")}>
                <XCircle className="h-4 w-4" /> Reject
              </Button>
            )}
            {!closed && (
              <Button onClick={() => openMove()} disabled={!stages.length}>
                {application.status === "rejected" ? "Reopen" : nextStage ? `Move to ${nextStage.name}` : "Move stage"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </>
        }
      />

      {/* Pipeline progress */}
      {stages.length > 0 && (
        <Card className="mb-6 overflow-x-auto p-4">
          <ol className="flex min-w-max items-center gap-2">
            {stages.map((item, index) => {
              const done = index < currentIndex;
              const current = index === currentIndex;
              return (
                <li key={item.alias} className="flex items-center gap-2">
                  <button
                    disabled={closed || (current && application.status !== "rejected")}
                    onClick={() => openMove(item.alias)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-medium transition",
                      current && application.status === "rejected" && "bg-red-100 text-red-700 ring-1 ring-red-300",
                      current && application.status !== "rejected" && "bg-brand-600 text-white",
                      done && "bg-brand-50 text-brand-700 hover:bg-brand-100",
                      !current && !done && "bg-slate-100 text-slate-500 hover:bg-slate-200",
                    )}
                  >
                    {item.name}
                  </button>
                  {index < stages.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-slate-300" />}
                </li>
              );
            })}
          </ol>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <Tabs<Tab>
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "overview", label: "Overview" },
              { value: "interviews", label: "Interviews", count: interviews.data?.count },
              { value: "scorecards", label: "Scorecards", count: scorecards.data?.count },
              { value: "history", label: "History" },
            ]}
          />

          {tab === "overview" && (
            <Card className="p-5">
              <h2 className="mb-2 font-semibold">Cover letter</h2>
              {application.cover_letter ? (
                <p className="prose-text text-sm text-slate-700">{application.cover_letter}</p>
              ) : (
                <p className="text-sm text-slate-500">No cover letter.</p>
              )}
            </Card>
          )}

          {tab === "interviews" && (
            <Card>
              <CardHeader
                title="Interviews"
                action={
                  application.status === "active" && (
                    <Button size="sm" onClick={() => setInterviewForm({})}>
                      <CalendarPlus className="h-4 w-4" /> Schedule
                    </Button>
                  )
                }
              />
              {interviews.loading ? (
                <Loading />
              ) : interviews.data?.results.length ? (
                <ul className="divide-y divide-slate-100">
                  {interviews.data.results.map((interview) => (
                    <InterviewRow key={interview.alias} interview={interview} onEdit={() => setInterviewForm({ interview })} />
                  ))}
                </ul>
              ) : (
                <EmptyState title="No interviews yet" description={application.status === "active" ? "Schedule the first one." : undefined} />
              )}
            </Card>
          )}

          {tab === "scorecards" && (
            <Card>
              <CardHeader
                title="Scorecards"
                description={avgScore ? `Team average ${avgScore} / 5` : undefined}
                action={
                  <Button size="sm" onClick={() => setScorecardForm({})}>
                    <Plus className="h-4 w-4" /> Add scorecard
                  </Button>
                }
              />
              {scorecards.loading ? (
                <Loading />
              ) : scorecards.data?.results.length ? (
                <ul className="divide-y divide-slate-100">
                  {scorecards.data.results.map((card) => {
                    const mine = card.reviewer?.alias === user?.alias || user?.user_type === "ADMIN";
                    return (
                      <li key={card.alias} className="px-5 py-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{fullName(card.reviewer)}</p>
                              <StatusBadge value={card.recommendation}>{label(RECOMMENDATIONS, card.recommendation)}</StatusBadge>
                            </div>
                            <p className="text-xs text-slate-500">
                              {timeAgo(card.created_at)}
                              {card.interview &&
                                ` · ${interviews.data?.results.find((item) => item.alias === card.interview)?.title ?? "Interview"}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {card.average_score != null && (
                              <span className="inline-flex items-center gap-1 text-sm font-semibold">
                                <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {card.average_score}
                              </span>
                            )}
                            {mine && (
                              <Button variant="ghost" size="sm" onClick={() => setScorecardForm({ scorecard: card })}>
                                Edit
                              </Button>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {card.criteria.map((criterion) => (
                            <div key={criterion.name} className="rounded-lg bg-slate-50 px-3 py-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm text-slate-700">{criterion.name}</span>
                                <StarRating value={criterion.score} />
                              </div>
                              {criterion.comment && <p className="mt-1 text-xs text-slate-500">{criterion.comment}</p>}
                            </div>
                          ))}
                        </div>
                        {card.comments && <p className="prose-text mt-3 text-sm text-slate-700">{card.comments}</p>}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyState title="No scorecards yet" description="Add your evaluation after an interview." />
              )}
            </Card>
          )}

          {tab === "history" && (
            <Card>
              <CardHeader title="History" description="Internal notes are visible only to your team." />
              {history.loading ? (
                <Loading />
              ) : history.data?.results.length ? (
                <ol className="relative space-y-5 px-5 py-5">
                  {history.data.results.map((event) => (
                    <li key={event.alias} className="relative flex gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                        <History className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm text-slate-800">
                          {event.from_stage ? (
                            event.from_stage === event.to_stage ? (
                              <>
                                Marked <StatusBadge value={event.status} /> in <b>{event.to_stage}</b>
                              </>
                            ) : (
                              <>
                                Moved from <b>{event.from_stage}</b> to <b>{event.to_stage}</b>
                                {event.status !== "active" && (
                                  <>
                                    {" "}
                                    · <StatusBadge value={event.status} />
                                  </>
                                )}
                              </>
                            )
                          ) : (
                            <>
                              Applied — entered <b>{event.to_stage}</b>
                            </>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">
                          {fullName(event.created_by)} · {formatDateTime(event.created_at)}
                        </p>
                        {event.note && <p className="mt-1 rounded-md bg-amber-50 px-2 py-1 text-sm text-amber-900">{event.note}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <EmptyState title="No history" />
              )}
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <StatusBadge value={application.status} />
              <Badge>{label(APPLICATION_SOURCES, application.source)}</Badge>
            </div>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-slate-700">
                <Mail className="h-4 w-4 text-slate-400" />
                <a href={`mailto:${candidate.email}`} className="truncate hover:text-brand-700">
                  {candidate.email}
                </a>
              </div>
              {candidate.phone && (
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <a href={`tel:${candidate.phone}`} className="hover:text-brand-700">
                    {candidate.phone}
                  </a>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-3">
                <dt className="text-slate-500">Applied</dt>
                <dd>{formatDate(application.created_at)}</dd>
              </div>
              {application.closed_at && (
                <div className="flex justify-between">
                  <dt className="text-slate-500">Closed</dt>
                  <dd>{formatDate(application.closed_at)}</dd>
                </div>
              )}
              {avgScore && (
                <div className="flex justify-between">
                  <dt className="text-slate-500">Avg. score</dt>
                  <dd className="inline-flex items-center gap-1 font-medium">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {avgScore}
                  </dd>
                </div>
              )}
            </dl>
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold">Resume</h2>
            <ResumeButton application={application} />
          </Card>
        </aside>
      </div>

      <Modal
        open={action !== null}
        onClose={() => setAction(null)}
        title={action === "move" ? "Move candidate" : "Reject application"}
        description={
          action === "move"
            ? "The candidate is told the new stage. Moving to a Hired stage marks them hired."
            : "The candidate gets a polite email. You can reopen the application later by moving it."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setAction(null)}>
              Cancel
            </Button>
            <Button variant={action === "reject" ? "danger" : "primary"} onClick={run} loading={busy} disabled={action === "move" && !stage}>
              {action === "move" ? "Move" : "Reject"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {action === "move" && (
            <Field label="Stage">
              {(id) => (
                <Select
                  id={id}
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                  options={stages
                    .filter((item) => item.alias !== application.stage.alias || application.status === "rejected")
                    .map((item) => ({ value: item.alias, label: item.name }))}
                />
              )}
            </Field>
          )}
          <Field label="Internal note" hint="Only your team sees this.">
            {(id) => <Textarea id={id} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
        </div>
      </Modal>

      {interviewForm && (
        <InterviewForm
          applicationAlias={application.alias}
          companyAlias={job.data?.company ?? null}
          interview={interviewForm.interview}
          onClose={() => setInterviewForm(null)}
          onSaved={() => {
            setInterviewForm(null);
            interviews.reload();
            toast.success("Interview saved.");
          }}
        />
      )}
      {scorecardForm && (
        <ScorecardForm
          applicationAlias={application.alias}
          interviews={interviews.data?.results ?? []}
          scorecard={scorecardForm.scorecard}
          onClose={() => setScorecardForm(null)}
          onSaved={() => {
            setScorecardForm(null);
            scorecards.reload();
            toast.success("Scorecard saved.");
          }}
        />
      )}
    </>
  );
}
