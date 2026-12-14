"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { StaffOnly } from "@/components/AppShell";
import { JobForm } from "@/components/JobForm";
import { useToast } from "@/components/toast";
import { Loading, PageHeader } from "@/components/ui";

function NewJob() {
  const router = useRouter();
  const toast = useToast();
  const company = useSearchParams().get("company") || undefined;
  return (
    <StaffOnly>
      <PageHeader back={{ href: "/manage-jobs", label: "Jobs" }} title="Post a job" description="Save it as a draft or publish it right away." />
      <div className="max-w-4xl">
        <JobForm
          defaultCompany={company}
          onSaved={(job) => {
            toast.success(job.status === "open" ? "Job published." : "Job saved.");
            router.push(`/manage-jobs/${job.alias}`);
          }}
        />
      </div>
    </StaffOnly>
  );
}

export default function NewJobPage() {
  return (
    <Suspense fallback={<Loading />}>
      <NewJob />
    </Suspense>
  );
}
