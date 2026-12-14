"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { invalidateManagedCompanies } from "@/lib/hooks";
import { StaffOnly } from "@/components/AppShell";
import { CompanyForm } from "@/components/CompanyForm";
import { useToast } from "@/components/toast";
import { Loading, PageHeader } from "@/components/ui";

function NewCompany() {
  const router = useRouter();
  const toast = useToast();
  const welcome = useSearchParams().get("welcome");
  return (
    <StaffOnly>
      <PageHeader
        back={{ href: "/companies", label: "Companies" }}
        title={welcome ? "Welcome! Let's set up your company" : "New company"}
        description="You become its first team member. You can change all of this later."
      />
      <div className="max-w-4xl">
        <CompanyForm
          onSaved={(company) => {
            invalidateManagedCompanies();
            toast.success("Company created.");
            router.push(`/companies/${company.alias}`);
          }}
        />
      </div>
    </StaffOnly>
  );
}

export default function NewCompanyPage() {
  return (
    <Suspense fallback={<Loading />}>
      <NewCompany />
    </Suspense>
  );
}
