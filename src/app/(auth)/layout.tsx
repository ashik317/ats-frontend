import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </div>
      <div className="hidden flex-col justify-center bg-gradient-to-br from-brand-700 to-brand-900 p-16 text-white lg:flex">
        <h2 className="max-w-md text-3xl font-semibold leading-tight">
          Hiring and job hunting, without the spreadsheets.
        </h2>
        <ul className="mt-8 space-y-4 text-brand-100">
          {[
            "Apply to open roles with one saved resume",
            "Follow every application from Applied to Hired",
            "Schedule interviews and share scorecards with your team",
            "See your hiring funnel at a glance",
          ].map((text) => (
            <li key={text} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-300" />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
