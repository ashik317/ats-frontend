"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Video } from "lucide-react";
import { withQuery } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import type { Interview, Paginated } from "@/lib/types";
import { INTERVIEW_STATUSES, INTERVIEW_TYPES, label } from "@/lib/choices";
import { Card, EmptyState, ErrorBox, Loading, PageHeader, Pagination, Select, StatusBadge, Tabs } from "@/components/ui";

type When = "upcoming" | "past" | "all";

export default function InterviewsPage() {
  const { isStaff, user } = useAuth();
  const [when, setWhen] = useState<When>("upcoming");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [mineOnly, setMineOnly] = useState(false);
  const [page, setPage] = useState(1);
  const now = useMemo(() => new Date().toISOString(), []);

  useEffect(() => setPage(1), [when, status, type, mineOnly]);

  const { data, loading, error } = useApi<Paginated<Interview>>(
    withQuery("/interview-list/", {
      page,
      status,
      interview_type: type,
      interviewer: mineOnly ? user?.alias : undefined,
      scheduled_after: when === "upcoming" ? now : undefined,
      scheduled_before: when === "past" ? now : undefined,
      ordering: when === "past" ? "-scheduled_at" : "scheduled_at",
    }),
  );

  // Group by day for a calendar-like list.
  const groups = useMemo(() => {
    const map = new Map<string, Interview[]>();
    for (const interview of data?.results ?? []) {
      const day = new Date(interview.scheduled_at).toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      map.set(day, [...(map.get(day) ?? []), interview]);
    }
    return [...map.entries()];
  }, [data]);

  return (
    <>
      <PageHeader
        title="Interviews"
        description={isStaff ? "Interviews for applications at your companies." : "Your interviews with companies."}
      />
      <Tabs<When>
        value={when}
        onChange={setWhen}
        tabs={[
          { value: "upcoming", label: "Upcoming" },
          { value: "past", label: "Past" },
          { value: "all", label: "All" },
        ]}
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Select className="w-44" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="Any status" options={INTERVIEW_STATUSES} />
        <Select className="w-44" value={type} onChange={(e) => setType(e.target.value)} placeholder="Any type" options={INTERVIEW_TYPES} />
        {isStaff && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
            Only where I interview
          </label>
        )}
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox error={error} />
      ) : groups.length ? (
        <div className="space-y-6">
          {groups.map(([day, items]) => (
            <section key={day}>
              <h2 className="mb-2 text-sm font-semibold text-slate-500">{day}</h2>
              <Card>
                <ul className="divide-y divide-slate-100">
                  {items.map((interview) => (
                    <li key={interview.alias} className="flex flex-wrap items-center gap-4 px-5 py-4">
                      <div className="w-20 shrink-0 text-sm">
                        <p className="font-semibold text-slate-900">
                          {new Date(interview.scheduled_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                        </p>
                        <p className="text-xs text-slate-500">{interview.duration_minutes} min</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/applications/${interview.application}`} className="font-medium text-slate-900 hover:text-brand-700">
                            {interview.title}
                          </Link>
                          <StatusBadge value={interview.status} />
                        </div>
                        <p className="text-sm text-slate-500">
                          {interview.job_title} · {label(INTERVIEW_TYPES, interview.interview_type)}
                        </p>
                        {interview.location && (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                            <MapPin className="h-3.5 w-3.5" /> {interview.location}
                          </p>
                        )}
                      </div>
                      {interview.meeting_link && interview.status === "scheduled" && (
                        <a
                          href={interview.meeting_link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-100"
                        >
                          <Video className="h-4 w-4" /> Join
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
          {data && <Pagination page={page} count={data.count} onChange={setPage} />}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title={when === "upcoming" ? "No upcoming interviews" : "No interviews found"}
            description={isStaff ? "Schedule interviews from an application page." : undefined}
          />
        </Card>
      )}
    </>
  );
}
