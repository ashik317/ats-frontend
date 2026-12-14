"use client";

import Link from "next/link";
import { Building2, Globe, MapPin, Plus } from "lucide-react";
import { mediaUrl } from "@/lib/api";
import { useManagedCompanies } from "@/lib/hooks";
import { HIRING_STATUSES, INDUSTRIES, label } from "@/lib/choices";
import { StaffOnly } from "@/components/AppShell";
import { Badge, ButtonLink, Card, EmptyState, ErrorBox, Loading, PageHeader } from "@/components/ui";

export default function CompaniesPage() {
  const companies = useManagedCompanies();

  return (
    <StaffOnly>
      <PageHeader
        title="Companies"
        description="Companies you manage. Invite other recruiters from a company's Team tab."
        action={
          <ButtonLink href="/companies/new">
            <Plus className="h-4 w-4" /> New company
          </ButtonLink>
        }
      />
      {companies.loading ? (
        <Loading />
      ) : companies.error ? (
        <ErrorBox error={companies.error} />
      ) : companies.data?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {companies.data.map((company) => (
            <Link key={company.alias} href={`/companies/${company.alias}`}>
              <Card className="h-full p-5 transition hover:border-brand-300 hover:shadow-md">
                <div className="flex items-start gap-3">
                  {company.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={mediaUrl(company.logo)!} alt="" className="h-12 w-12 rounded-lg object-cover" />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <Building2 className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{company.company_name || "Unnamed company"}</p>
                    <p className="text-sm text-slate-500">{label(INDUSTRIES, company.industry)}</p>
                  </div>
                </div>
                <div className="mt-4 space-y-1 text-sm text-slate-600">
                  {company.location && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-400" /> {company.location}
                    </p>
                  )}
                  {company.website_url && (
                    <p className="flex items-center gap-1.5 truncate">
                      <Globe className="h-4 w-4 text-slate-400" /> {company.website_url.replace(/^https?:\/\//, "")}
                    </p>
                  )}
                </div>
                {company.hiring_status && (
                  <div className="mt-4">
                    <Badge tone={company.hiring_status === "hiring" ? "green" : "gray"}>{label(HIRING_STATUSES, company.hiring_status)}</Badge>
                  </div>
                )}
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Building2 className="h-5 w-5" />}
            title="No companies yet"
            description="Create your company to start posting jobs. Already have one? Ask a teammate to add you to it."
            action={<ButtonLink href="/companies/new">Create company</ButtonLink>}
          />
        </Card>
      )}
    </StaffOnly>
  );
}
