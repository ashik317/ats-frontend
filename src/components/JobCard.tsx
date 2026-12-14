import Link from "next/link";
import { Building2, Clock, MapPin, Wallet } from "lucide-react";
import type { Job } from "@/lib/types";
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, REMOTE_OPTIONS, label } from "@/lib/choices";
import { formatSalary, timeAgo } from "@/lib/format";
import { Badge } from "./ui";

export function JobCard({ job, href }: { job: Job; href?: string }) {
  const salary = formatSalary(job);
  return (
    <Link
      href={href ?? `/jobs/${job.alias}`}
      className="group block rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow-md"
    >
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Building2 className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-slate-900 group-hover:text-brand-700">{job.title}</h3>
          <p className="text-sm text-slate-600">{job.company_name || "Company"}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            {job.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {job.location}
              </span>
            )}
            {salary && (
              <span className="inline-flex items-center gap-1">
                <Wallet className="h-3.5 w-3.5" />
                {salary}
              </span>
            )}
            {job.published_at && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {timeAgo(job.published_at)}
              </span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="blue">{label(EMPLOYMENT_TYPES, job.employment_type)}</Badge>
            <Badge>{label(REMOTE_OPTIONS, job.remote_option)}</Badge>
            <Badge>{label(EXPERIENCE_LEVELS, job.experience_level)}</Badge>
            {job.skills.slice(0, 3).map((skill) => (
              <Badge key={skill} tone="purple">
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}
