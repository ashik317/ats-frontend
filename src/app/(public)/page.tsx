"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarCheck, KanbanSquare, MapPin, Search, ShieldCheck, Users } from "lucide-react";
import { useApi } from "@/lib/hooks";
import type { Job, Paginated } from "@/lib/types";
import { JobCard } from "@/components/JobCard";
import { Button, ButtonLink, EmptyState, ErrorBox, Loading } from "@/components/ui";

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const { data, loading, error } = useApi<Paginated<Job>>("/job-list/?status=open&ordering=-published_at");

  const onSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (location) params.set("location", location);
    router.push(`/jobs?${params.toString()}`);
  };

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-[#f7f8fa]">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-4 inline-flex rounded-full bg-white px-3 py-1 text-xs font-medium text-brand-700 shadow-sm ring-1 ring-brand-100">
              {data ? `${data.count} open roles right now` : "Your next role starts here"}
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Find work you love. <span className="text-brand-600">Hire people who fit.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
              Search open jobs and apply in minutes, or run your whole hiring pipeline in one place.
            </p>
          </div>

          <form
            onSubmit={onSearch}
            className="mx-auto mt-10 flex max-w-3xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-200 sm:flex-row"
          >
            <label className="flex flex-1 items-center gap-2 px-3">
              <Search className="h-5 w-5 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Job title, skill or company"
                className="h-12 w-full bg-transparent text-sm outline-none"
              />
            </label>
            <label className="flex flex-1 items-center gap-2 border-slate-200 px-3 sm:border-l">
              <MapPin className="h-5 w-5 text-slate-400" />
              <input
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="City or country"
                className="h-12 w-full bg-transparent text-sm outline-none"
              />
            </label>
            <Button type="submit" size="lg">
              Search jobs
            </Button>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Latest jobs</h2>
            <p className="text-sm text-slate-500">Freshly posted roles from companies hiring now.</p>
          </div>
          <ButtonLink href="/jobs" variant="ghost" className="shrink-0 whitespace-nowrap">
            View all <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorBox error={error} />
        ) : data && data.results.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {data.results.slice(0, 6).map((job) => (
              <JobCard key={job.alias} job={job} />
            ))}
          </div>
        ) : (
          <EmptyState title="No open jobs yet" description="Check back soon." />
        )}
      </section>

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight">Hiring? Run it all in one place.</h2>
              <p className="mt-3 text-slate-600">
                Post jobs, move candidates through your pipeline, schedule interviews without clashes, collect
                scorecards and see where people drop out.
              </p>
              <ButtonLink href="/register?role=RECRUITER" className="mt-6" size="lg">
                Start hiring for free
              </ButtonLink>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: KanbanSquare, title: "Pipeline board", text: "Drag candidates from Applied to Hired." },
                { icon: CalendarCheck, title: "Interviews", text: "Conflict checks and automatic reminders." },
                { icon: Users, title: "Team hiring", text: "Invite recruiters and share scorecards." },
                { icon: ShieldCheck, title: "Private resumes", text: "Only your team can open them." },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl border border-slate-200 p-5">
                  <Icon className="h-6 w-6 text-brand-600" />
                  <p className="mt-3 font-medium">{title}</p>
                  <p className="mt-1 text-sm text-slate-500">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
