"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Briefcase, ExternalLink, KanbanSquare, Pencil, Plus, Search } from "lucide-react";
import { withQuery } from "@/lib/api";
import { useApi, useDebounced, useManagedCompanies } from "@/lib/hooks";
import type { Job, Paginated } from "@/lib/types";
import { EMPLOYMENT_TYPES, JOB_STATUSES, label } from "@/lib/choices";
import { formatDate } from "@/lib/format";
import { StaffOnly } from "@/components/AppShell";
import { ButtonLink, Card, EmptyState, ErrorBox, Loading, PageHeader, Pagination, Select, StatusBadge } from "@/components/ui";

function JobsList() {
  const params = useSearchParams();
  const companies = useManagedCompanies();
  const [company, setCompany] = useState(params.get("company") || "");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search);

  // The job list also shows other companies' open jobs, so always filter by one company.
  const selected = company || companies.data?.[0]?.alias || "";
  useEffect(() => setPage(1), [selected, status, debounced]);

  const jobs = useApi<Paginated<Job>>(
    selected ? withQuery("/job-list/", { company: selected, status, search: debounced, page, ordering: "-created_at" }) : null,
  );

  return (
    <StaffOnly>
      <PageHeader
        title="Jobs"
        description="Post jobs and follow candidates through your pipeline."
        action={
          <ButtonLink href={`/manage-jobs/new${selected ? `?company=${selected}` : ""}`}>
            <Plus className="h-4 w-4" /> Post a job
          </ButtonLink>
        }
      />
      {companies.loading ? (
        <Loading />
      ) : !companies.data?.length ? (
        <Card>
          <EmptyState
            icon={<Briefcase className="h-5 w-5" />}
            title="Create a company first"
            description="Jobs belong to a company."
            action={<ButtonLink href="/companies/new">Create company</ButtonLink>}
          />
        </Card>
      ) : (
        <>
          <Card className="mb-4 p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                value={selected}
                onChange={(e) => setCompany(e.target.value)}
                options={companies.data.map((item) => ({ value: item.alias, label: item.company_name || "Unnamed" }))}
              />
              <Select value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={JOB_STATUSES} />
              <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 shadow-sm">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search jobs"
                  className="h-10 w-full bg-transparent text-sm outline-none"
                />
              </label>
            </div>
          </Card>
          <Card>
            {jobs.loading ? (
              <Loading />
            ) : jobs.error ? (
              <div className="p-5">
                <ErrorBox error={jobs.error} />
              </div>
            ) : jobs.data?.results.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Job</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3">Deadline</th>
                      <th className="px-5 py-3">Created</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {jobs.data.results.map((job) => (
                      <tr key={job.alias} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <Link href={`/manage-jobs/${job.alias}`} className="font-medium text-slate-900 hover:text-brand-700">
                            {job.title}
                          </Link>
                          <p className="text-xs text-slate-500">{job.location || "—"}</p>
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge value={job.status} />
                          {job.status === "open" && !job.is_accepting && <p className="mt-1 text-xs text-amber-700">Deadline passed</p>}
                        </td>
                        <td className="px-5 py-3 text-slate-600">{label(EMPLOYMENT_TYPES, job.employment_type)}</td>
                        <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatDate(job.deadline)}</td>
                        <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatDate(job.created_at)}</td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-1">
                            <ButtonLink href={`/manage-jobs/${job.alias}`} variant="ghost" size="sm">
                              <KanbanSquare className="h-4 w-4" /> Board
                            </ButtonLink>
                            <ButtonLink href={`/manage-jobs/${job.alias}/edit`} variant="ghost" size="sm">
                              <Pencil className="h-4 w-4" />
                            </ButtonLink>
                            {job.is_accepting && (
                              <ButtonLink href={`/jobs/${job.alias}`} variant="ghost" size="sm">
                                <ExternalLink className="h-4 w-4" />
                              </ButtonLink>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={<Briefcase className="h-5 w-5" />}
                title="No jobs here yet"
                action={<ButtonLink href={`/manage-jobs/new?company=${selected}`}>Post a job</ButtonLink>}
              />
            )}
          </Card>
          {jobs.data && <Pagination page={page} count={jobs.data.count} onChange={setPage} />}
        </>
      )}
    </StaffOnly>
  );
}

export default function ManageJobsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <JobsList />
    </Suspense>
  );
}
