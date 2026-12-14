"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Download, FileText, Inbox, Search, Trophy, Users } from "lucide-react";
import { downloadFile, withQuery } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi, useManagedCompanies } from "@/lib/hooks";
import type { Application, Interview, Overview, Paginated } from "@/lib/types";
import { APPLICATION_SOURCES, APPLICATION_STATUSES, INTERVIEW_TYPES, JOB_STATUSES, label } from "@/lib/choices";
import { formatDateTime, fullName, timeAgo } from "@/lib/format";
import { BarList } from "@/components/BarList";
import { useToast } from "@/components/toast";
import {
  Button,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  ErrorBox,
  Input,
  Loading,
  PageHeader,
  Select,
  StatCard,
  StatusBadge,
} from "@/components/ui";

export default function DashboardPage() {
  const { isStaff } = useAuth();
  return isStaff ? <StaffDashboard /> : <CandidateDashboard />;
}

function useUpcomingInterviews() {
  // Computed once per visit, so the query string stays stable between renders.
  const now = useMemo(() => new Date().toISOString(), []);
  return useApi<Paginated<Interview>>(
    withQuery("/interview-list/", { status: "scheduled", scheduled_after: now, ordering: "scheduled_at" }),
  );
}

function UpcomingInterviews({ data, loading }: { data?: Paginated<Interview>; loading: boolean }) {
  return (
    <Card>
      <CardHeader
        title="Upcoming interviews"
        action={
          <Link href="/interviews" className="text-sm font-medium text-brand-700 hover:underline">
            View all
          </Link>
        }
      />
      {loading ? (
        <Loading />
      ) : data?.results.length ? (
        <ul className="divide-y divide-slate-100">
          {data.results.slice(0, 5).map((interview) => (
            <li key={interview.alias} className="flex items-start gap-3 px-5 py-3">
              <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <span className="text-[10px] font-semibold uppercase leading-none">
                  {new Date(interview.scheduled_at).toLocaleString(undefined, { month: "short" })}
                </span>
                <span className="text-sm font-bold leading-none">{new Date(interview.scheduled_at).getDate()}</span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{interview.title}</p>
                <p className="truncate text-xs text-slate-500">
                  {interview.job_title} · {label(INTERVIEW_TYPES, interview.interview_type)} ·{" "}
                  {formatDateTime(interview.scheduled_at)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="No upcoming interviews" />
      )}
    </Card>
  );
}

function CandidateDashboard() {
  const { user } = useAuth();
  const all = useApi<Paginated<Application>>("/application-list/?ordering=-created_at");
  const active = useApi<Paginated<Application>>("/application-list/?status=active");
  const hired = useApi<Paginated<Application>>("/application-list/?status=hired");
  const interviews = useUpcomingInterviews();

  return (
    <>
      <PageHeader
        title={`Hi${user?.first_name ? `, ${user.first_name}` : ""} 👋`}
        description="Here's where your job search stands."
        action={
          <ButtonLink href="/jobs">
            <Search className="h-4 w-4" /> Find jobs
          </ButtonLink>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Applications" value={all.data?.count ?? "—"} icon={<FileText className="h-5 w-5" />} />
        <StatCard label="In progress" value={active.data?.count ?? "—"} icon={<Clock className="h-5 w-5" />} />
        <StatCard label="Upcoming interviews" value={interviews.data?.count ?? "—"} icon={<CalendarDays className="h-5 w-5" />} />
        <StatCard label="Offers accepted" value={hired.data?.count ?? "—"} icon={<Trophy className="h-5 w-5" />} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader
            title="Recent applications"
            action={
              <Link href="/applications" className="text-sm font-medium text-brand-700 hover:underline">
                View all
              </Link>
            }
          />
          {all.loading ? (
            <Loading />
          ) : all.error ? (
            <div className="p-5">
              <ErrorBox error={all.error} />
            </div>
          ) : all.data?.results.length ? (
            <ul className="divide-y divide-slate-100">
              {all.data.results.slice(0, 6).map((application) => (
                <li key={application.alias}>
                  <Link href={`/applications/${application.alias}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-slate-50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{application.job_title}</p>
                      <p className="truncate text-xs text-slate-500">
                        {application.company_name} · Applied {timeAgo(application.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-xs text-slate-500 sm:inline">{application.stage.name}</span>
                      <StatusBadge value={application.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<Inbox className="h-5 w-5" />}
              title="No applications yet"
              description="Find a role you like and apply in a couple of clicks."
              action={<ButtonLink href="/jobs">Browse jobs</ButtonLink>}
            />
          )}
        </Card>
        <UpcomingInterviews data={interviews.data} loading={interviews.loading} />
      </div>
    </>
  );
}

function StaffDashboard() {
  const toast = useToast();
  const companies = useManagedCompanies();
  const [filters, setFilters] = useState({ company: "", date_from: "", date_to: "" });
  const overview = useApi<Overview>(withQuery("/report/overview/", filters));
  const recent = useApi<Paginated<Application>>(
    withQuery("/application-list/", { ordering: "-created_at", job__company__alias: filters.company }),
  );
  const interviews = useUpcomingInterviews();
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadFile("/report/applications.csv", "applications.csv", filters);
    } catch (err) {
      toast.error(err);
    } finally {
      setExporting(false);
    }
  };

  const data = overview.data;
  const hired = data?.applications_by_status.hired ?? 0;
  const openJobs = data?.jobs_by_status.open ?? 0;

  return (
    <>
      <PageHeader
        title="Hiring overview"
        description="Numbers cover the companies you manage."
        action={
          <Button variant="outline" onClick={exportCsv} loading={exporting}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <Card className="mb-6 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            value={filters.company}
            onChange={(e) => setFilters({ ...filters, company: e.target.value })}
            placeholder="All companies"
            options={(companies.data ?? []).map((company) => ({ value: company.alias, label: company.company_name || "Unnamed" }))}
          />
          <Input type="date" aria-label="From" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} />
          <Input type="date" aria-label="To" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} />
        </div>
      </Card>

      {!companies.loading && companies.data?.length === 0 && (
        <Card className="mb-6">
          <EmptyState
            title="Set up your company first"
            description="Create a company profile, then post your first job."
            action={<ButtonLink href="/companies/new">Create company</ButtonLink>}
          />
        </Card>
      )}

      <ErrorBox error={overview.error} className="mb-6" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Applications" value={data?.applications ?? "—"} icon={<FileText className="h-5 w-5" />} />
        <StatCard label="Hired" value={hired} icon={<Trophy className="h-5 w-5" />} />
        <StatCard
          label="Avg. days to hire"
          value={data?.average_days_to_hire != null ? data.average_days_to_hire.toFixed(1) : "—"}
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard label="Upcoming interviews" value={data?.upcoming_interviews ?? "—"} hint={`${openJobs} open jobs`} icon={<Users className="h-5 w-5" />} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Applications by status" />
          <div className="p-5">{data ? <BarList data={data.applications_by_status} choices={APPLICATION_STATUSES} /> : <Loading />}</div>
        </Card>
        <Card>
          <CardHeader title="Applications by source" />
          <div className="p-5">{data ? <BarList data={data.applications_by_source} choices={APPLICATION_SOURCES} /> : <Loading />}</div>
        </Card>
        <Card>
          <CardHeader title="Jobs by status" />
          <div className="p-5">{data ? <BarList data={data.jobs_by_status} choices={JOB_STATUSES} /> : <Loading />}</div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader
            title="Latest applications"
            action={
              <Link href="/applications" className="text-sm font-medium text-brand-700 hover:underline">
                View all
              </Link>
            }
          />
          {recent.loading ? (
            <Loading />
          ) : recent.data?.results.length ? (
            <ul className="divide-y divide-slate-100">
              {recent.data.results.slice(0, 6).map((application) => (
                <li key={application.alias}>
                  <Link href={`/applications/${application.alias}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-slate-50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{fullName(application.candidate)}</p>
                      <p className="truncate text-xs text-slate-500">
                        {application.job_title} · {timeAgo(application.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-xs text-slate-500 sm:inline">{application.stage.name}</span>
                      <StatusBadge value={application.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<Inbox className="h-5 w-5" />} title="No applications yet" />
          )}
        </Card>
        <UpcomingInterviews data={interviews.data} loading={interviews.loading} />
      </div>
    </>
  );
}
