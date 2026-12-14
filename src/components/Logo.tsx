import Link from "next/link";
import { BriefcaseBusiness } from "lucide-react";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold text-slate-900">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
        <BriefcaseBusiness className="h-4 w-4" />
      </span>
      <span className="text-lg tracking-tight">HireTrack</span>
    </Link>
  );
}
