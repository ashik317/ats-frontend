"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Inbox, Search } from "lucide-react";
import { fetchAll, withQuery } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi, useDebounced, useLoader, useManagedCompanies } from "@/lib/hooks";
import type { Application, Job, Paginated } from "@/lib/types";
import { APPLICATION_SOURCES, APPLICATION_STATUSES, label } from "@/lib/choices";
import { formatDate, fullName } from "@/lib/format";
import { ButtonLink, Card, EmptyState, ErrorBox, Input, Loading, PageHeader, Pagination, Select, StatusBadge } from "@/components/ui";

function ApplicationsList() {
  const { isStaff } = useAuth();
  const params = useSearchParams();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState(params.get("status") || "");
  const [company, setCompany] = useState(params.get("company") || "");
  const [job, setJob] = useState(params.get("job") || "");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);

  const companies = useManagedCompanies();
  const jobs = useLoader<Job[]>(
    () => (isStaff && company ? fetchAll<Job>("/job-list/", { company }) : Promise.resolve([])),
    [isStaff, company],
  );

  useEffect(() => setPage(1), [status, company, job, debouncedSearch]);

  const { data, loading, error } = useApi<Paginated<Application>>(
    withQuery("/application-list/", {
      page,
      status,
      search: debouncedSearch,
      job__company__alias: company,
      job__alias: job,
      ordering: "-created_at",
    }),
  );

  return (
    <>
      <PageHeader
        title={isStaff ? "Applications" : "My applications"}
        description={isStaff ? "Every application to jobs at your companies." : "Track every job you've applied for."}
        action={!isStaff && <ButtonLink href="/jobs">Find more jobs</ButtonLink>}
      />

      <Card className="mb-4 p-4">
        <div className={`grid gap-3 ${isStaff ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2"}`}>
          <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 shadow-sm">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isStaff ? "Search candidate or job" : "Search job title"}
              className="h-10 w-full bg-transparent text-sm outline-none"
            />
          </label>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={APPLICATION_STATUSES} />
          {isStaff && (
            <>
              <Select
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  setJob("");
                }}
                placeholder="All companies"
                options={(companies.data ?? []).map((item) => ({ value: item.alias, label: item.company_name || "Unnamed" }))}
              />
              <Select
                value={job}
                onChange={(e) => setJob(e.target.value)}
                disabled={!company}
                placeholder={company ? "All jobs" : "Pick a company first"}
                options={(jobs.data ?? []).map((item) => ({ value: item.alias, label: item.title }))}
              />
            </>
          )}
        </div>
      </Card>

      <Card>
        {loading ? (
          <Loading />
        ) : error ? (
          <div className="p-5">
            <ErrorBox error={error} />
          </div>
        ) : data?.results.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  {isStaff && <th className="px-5 py-3">Candidate</th>}
                  <th className="px-5 py-3">Job</th>
                  <th className="px-5 py-3">Stage</th>
                  <th className="px-5 py-3">Status</th>
                  {isStaff && <th className="px-5 py-3">Source</th>}
                  <th className="px-5 py-3">Applied</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.results.map((application) => (
                  <tr key={application.alias} className="hover:bg-slate-50">
                    {isStaff && (
                      <td className="px-5 py-3">
                        <Link href={`/applications/${application.alias}`} className="font-medium text-slate-900 hover:text-brand-700">
                          {fullName(application.candidate)}
                        </Link>
                        <p className="text-xs text-slate-500">{application.candidate.email}</p>
                      </td>
                    )}
                    <td className="px-5 py-3">
                      <Link href={`/applications/${application.alias}`} className={isStaff ? "text-slate-700" : "font-medium text-slate-900 hover:text-brand-700"}>
                        {application.job_title}
                      </Link>
                      <p className="text-xs text-slate-500">{application.company_name}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{application.stage.name}</td>
                    <td className="px-5 py-3">
                      <StatusBadge value={application.status} />
                    </td>
                    {isStaff && <td className="px-5 py-3 text-slate-600">{label(APPLICATION_SOURCES, application.source)}</td>}
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatDate(application.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<Inbox className="h-5 w-5" />}
            title="No applications found"
            description={isStaff ? "Applications to your jobs will appear here." : "When you apply for a job, it shows up here."}
            action={!isStaff ? <ButtonLink href="/jobs">Browse jobs</ButtonLink> : undefined}
          />
        )}
      </Card>
      {data && <Pagination page={page} count={data.count} onChange={setPage} />}
    </>
  );
}

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ApplicationsList />
    </Suspense>
  );
}
