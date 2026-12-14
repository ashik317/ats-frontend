"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { Job } from "@/lib/types";
import { StaffOnly } from "@/components/AppShell";
import { JobForm } from "@/components/JobForm";
import { useToast } from "@/components/toast";
import { Button, Card, ErrorBox, Loading, Modal, PageHeader } from "@/components/ui";

export default function EditJobPage() {
  const { alias } = useParams<{ alias: string }>();
  const router = useRouter();
  const toast = useToast();
  const job = useApi<Job>(`/job-list/${alias}/`);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (job.loading) return <Loading />;
  if (job.error || !job.data) return <ErrorBox error={job.error || "Job not found."} />;

  const remove = async () => {
    setBusy(true);
    try {
      await api(`/job-list/${alias}/`, { method: "DELETE" });
      toast.success("Job deleted.");
      router.push("/manage-jobs");
    } catch (err) {
      toast.error(err);
      setBusy(false);
    }
  };

  return (
    <StaffOnly>
      <PageHeader back={{ href: `/manage-jobs/${alias}`, label: "Back to board" }} title={`Edit: ${job.data.title}`} description={job.data.company_name ?? undefined} />
      <div className="max-w-4xl">
        <JobForm
          job={job.data}
          onSaved={(saved) => {
            toast.success("Job saved.");
            router.push(`/manage-jobs/${saved.alias}`);
          }}
        />
        <Card className="mt-8 border-red-200 p-5">
          <h2 className="font-semibold text-red-700">Delete job</h2>
          <p className="mt-1 text-sm text-slate-600">
            Deletes the job and all of its applications. To stop new applications but keep the history, set the status to Closed instead.
          </p>
          <Button variant="danger" className="mt-3" onClick={() => setConfirm(true)}>
            <Trash2 className="h-4 w-4" /> Delete job
          </Button>
        </Card>
      </div>
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title="Delete this job?"
        description="Its applications, interviews and scorecards are deleted too."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="danger" onClick={remove} loading={busy}>Delete</Button>
          </>
        }
      >
        <p className="text-sm text-slate-700">{job.data.title}</p>
      </Modal>
    </StaffOnly>
  );
}
