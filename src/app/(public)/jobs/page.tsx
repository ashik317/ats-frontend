"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Briefcase, Search, SlidersHorizontal } from "lucide-react";
import { withQuery } from "@/lib/api";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Job, Paginated } from "@/lib/types";
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, REMOTE_OPTIONS } from "@/lib/choices";
import { JobCard } from "@/components/JobCard";
import { Button, EmptyState, ErrorBox, Input, Loading, Pagination, Select } from "@/components/ui";

const FILTERS = ["search", "location", "skill", "employment_type", "experience_level", "remote_option", "salary_at_least", "ordering"] as const;
type Filters = Record<(typeof FILTERS)[number], string>;

function JobsBoard() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const page = Number(params.get("page") || 1);

  const initial = Object.fromEntries(FILTERS.map((key) => [key, params.get(key) || ""])) as Filters;
  const [filters, setFilters] = useState<Filters>(initial);
  const [showFilters, setShowFilters] = useState(false);
  const debounced = useDebounced(filters);

  // Keep the URL in step with the filters, so results can be shared.
  useEffect(() => {
    const next = new URLSearchParams();
    FILTERS.forEach((key) => debounced[key] && next.set(key, debounced[key]));
    const changed = FILTERS.some((key) => (params.get(key) || "") !== debounced[key]);
    if (!changed) return;
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }, [debounced, params, pathname, router]);

  const query = Object.fromEntries(FILTERS.map((key) => [key, params.get(key) || ""]));
  const { data, loading, error } = useApi<Paginated<Job>>(
    withQuery("/job-list/", { ...query, status: "open", page, ordering: query.ordering || "-published_at" }),
  );

  const set = (key: keyof Filters) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters((current) => ({ ...current, [key]: event.target.value }));

  const goToPage = (next: number) => {
    const copy = new URLSearchParams(params.toString());
    copy.set("page", String(next));
    router.push(`${pathname}?${copy.toString()}`);
  };

  const clear = () => setFilters(Object.fromEntries(FILTERS.map((key) => [key, ""])) as Filters);

  const sidebar = (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700">Location</p>
        <Input placeholder="e.g. Dhaka" value={filters.location} onChange={set("location")} />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700">Skill</p>
        <Input placeholder="e.g. Python" value={filters.skill} onChange={set("skill")} />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700">Job type</p>
        <Select options={EMPLOYMENT_TYPES} placeholder="Any" value={filters.employment_type} onChange={set("employment_type")} />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700">Experience</p>
        <Select options={EXPERIENCE_LEVELS} placeholder="Any" value={filters.experience_level} onChange={set("experience_level")} />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700">Workplace</p>
        <Select options={REMOTE_OPTIONS} placeholder="Any" value={filters.remote_option} onChange={set("remote_option")} />
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700">Minimum salary</p>
        <Input type="number" min={0} placeholder="e.g. 50000" value={filters.salary_at_least} onChange={set("salary_at_least")} />
      </div>
      <Button variant="outline" className="w-full" onClick={clear}>
        Clear filters
      </Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Browse jobs</h1>
        <p className="text-sm text-slate-500">{data ? `${data.count} open roles` : "Open roles"}</p>
      </div>

      <div className="mb-6 flex gap-2">
        <label className="flex flex-1 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 shadow-sm focus-within:border-brand-500">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={filters.search}
            onChange={set("search")}
            placeholder="Search title, description or company"
            className="h-10 w-full bg-transparent text-sm outline-none"
          />
        </label>
        <Select
          className="w-44"
          value={filters.ordering}
          onChange={set("ordering")}
          options={[
            { value: "", label: "Newest first" },
            { value: "-salary_max", label: "Highest salary" },
            { value: "deadline", label: "Closing soon" },
          ]}
        />
        <Button variant="outline" className="lg:hidden" onClick={() => setShowFilters((v) => !v)}>
          <SlidersHorizontal className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className={showFilters ? "block" : "hidden lg:block"}>{sidebar}</aside>
        <div>
          {loading ? (
            <Loading />
          ) : error ? (
            <ErrorBox error={error} />
          ) : data && data.results.length ? (
            <>
              <div className="space-y-3">
                {data.results.map((job) => (
                  <JobCard key={job.alias} job={job} />
                ))}
              </div>
              <Pagination page={page} count={data.count} onChange={goToPage} />
            </>
          ) : (
            <EmptyState
              icon={<Briefcase className="h-6 w-6" />}
              title="No jobs match your search"
              description="Try fewer filters or a different keyword."
              action={
                <Button variant="outline" onClick={clear}>
                  Clear filters
                </Button>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <JobsBoard />
    </Suspense>
  );
}
