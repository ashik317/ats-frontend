"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Building2, Trash2 } from "lucide-react";
import { api, mediaUrl } from "@/lib/api";
import { invalidateManagedCompanies, useApi } from "@/lib/hooks";
import type { Company, UserRef } from "@/lib/types";
import { INDUSTRIES, label } from "@/lib/choices";
import { StaffOnly } from "@/components/AppShell";
import { CompanyForm } from "@/components/CompanyForm";
import {
  DepartmentsSection,
  DocumentsSection,
  LocationsSection,
  PipelinesSection,
  TeamSection,
} from "@/components/CompanySections";
import { useToast } from "@/components/toast";
import { Button, ButtonLink, Card, ErrorBox, Loading, Modal, PageHeader, Tabs } from "@/components/ui";

type Tab = "details" | "team" | "pipelines" | "departments" | "locations" | "documents";

export default function CompanyPage() {
  const { alias } = useParams<{ alias: string }>();
  const router = useRouter();
  const toast = useToast();
  const company = useApi<Company>(`/company-list/${alias}/`);
  // Members answer 404 unless you manage the company.
  const access = useApi<UserRef[]>(`/company-list/${alias}/members/`);
  const [tab, setTab] = useState<Tab>("details");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (company.loading || access.loading) return <Loading />;
  if (company.error || !company.data)
    return (
      <>
        <PageHeader title="Company" back={{ href: "/companies", label: "Companies" }} />
        <ErrorBox error={company.error || "Company not found."} />
      </>
    );
  if (access.error)
    return (
      <>
        <PageHeader title={company.data.company_name || "Company"} back={{ href: "/companies", label: "Companies" }} />
        <ErrorBox error="You are not a member of this company. Ask one of its recruiters to add you." />
      </>
    );

  const data = company.data;

  const remove = async () => {
    setDeleting(true);
    try {
      await api(`/company-list/${data.alias}/`, { method: "DELETE" });
      invalidateManagedCompanies();
      toast.success("Company deleted.");
      router.push("/companies");
    } catch (err) {
      toast.error(err);
      setDeleting(false);
    }
  };

  return (
    <StaffOnly>
      <PageHeader
        back={{ href: "/companies", label: "Companies" }}
        title={
          <span className="flex items-center gap-3">
            {data.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mediaUrl(data.logo)!} alt="" className="h-10 w-10 rounded-lg object-cover" />
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                <Building2 className="h-5 w-5" />
              </span>
            )}
            {data.company_name || "Unnamed company"}
          </span>
        }
        description={label(INDUSTRIES, data.industry)}
        action={
          <>
            <ButtonLink href={`/manage-jobs?company=${data.alias}`} variant="outline">
              View jobs
            </ButtonLink>
            <ButtonLink href={`/manage-jobs/new?company=${data.alias}`}>Post a job</ButtonLink>
          </>
        }
      />
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "details", label: "Details" },
          { value: "team", label: "Team", count: access.data?.length },
          { value: "pipelines", label: "Pipelines" },
          { value: "departments", label: "Departments" },
          { value: "locations", label: "Locations" },
          { value: "documents", label: "Documents" },
        ]}
      />
      <div className="max-w-4xl">
        {tab === "details" && (
          <>
            <CompanyForm
              company={data}
              onSaved={(saved) => {
                company.setData(saved);
                invalidateManagedCompanies();
                toast.success("Company saved.");
              }}
            />
            <Card className="mt-8 border-red-200 p-5">
              <h2 className="font-semibold text-red-700">Delete company</h2>
              <p className="mt-1 text-sm text-slate-600">
                This deletes the company with its jobs, applications and interviews. It can&apos;t be undone.
              </p>
              <Button variant="danger" className="mt-3" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="h-4 w-4" /> Delete company
              </Button>
            </Card>
          </>
        )}
        {tab === "team" && <TeamSection companyAlias={data.alias} />}
        {tab === "pipelines" && <PipelinesSection companyAlias={data.alias} />}
        {tab === "departments" && <DepartmentsSection companyAlias={data.alias} />}
        {tab === "locations" && <LocationsSection companyAlias={data.alias} />}
        {tab === "documents" && <DocumentsSection companyAlias={data.alias} />}
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        size="sm"
        title={`Delete ${data.company_name}?`}
        description="Everything that belongs to this company is deleted too."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove} loading={deleting}>
              Delete for good
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Jobs, applications, interviews, scorecards and pipelines of <b>{data.company_name}</b> will be removed.
        </p>
      </Modal>
    </StaffOnly>
  );
}
