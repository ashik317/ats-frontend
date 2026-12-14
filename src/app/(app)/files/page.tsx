"use client";

import { useState } from "react";
import { Download, FileText, FolderOpen, Trash2 } from "lucide-react";
import { api, downloadFile } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { CandidateFile, Paginated } from "@/lib/types";
import { FILE_TYPES, label } from "@/lib/choices";
import { formatDate, formatSize } from "@/lib/format";
import { FileUpload } from "@/components/FileUpload";
import { useToast } from "@/components/toast";
import { Badge, Button, Card, CardHeader, EmptyState, ErrorBox, Loading, Modal, PageHeader, Pagination, Select } from "@/components/ui";

export default function FilesPage() {
  const toast = useToast();
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const files = useApi<Paginated<CandidateFile>>(`/file-list/?page=${page}${type ? `&file_type=${type}` : ""}`);
  const [deleting, setDeleting] = useState<CandidateFile | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/file-list/${deleting.alias}/`, { method: "DELETE" });
      toast.success("File deleted.");
      setDeleting(null);
      files.reload();
    } catch (err) {
      // 409: the file was sent with an application, so it has to stay.
      toast.error(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="My files" description="Resumes and documents are private: only companies you apply to can open them." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader
            title="Uploaded files"
            action={
              <Select
                className="w-40"
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  setPage(1);
                }}
                placeholder="All types"
                options={FILE_TYPES}
              />
            }
          />
          {files.loading ? (
            <Loading />
          ) : files.error ? (
            <div className="p-5">
              <ErrorBox error={files.error} />
            </div>
          ) : files.data?.results.length ? (
            <ul className="divide-y divide-slate-100">
              {files.data.results.map((file) => (
                <li key={file.alias} className="flex items-center gap-3 px-5 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{file.original_name}</p>
                    <p className="text-xs text-slate-500">
                      {formatSize(file.size)} · {formatDate(file.created_at)}
                    </p>
                  </div>
                  <Badge>{label(FILE_TYPES, file.file_type)}</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Download"
                    onClick={() => downloadFile(file.download_url, file.original_name).catch(toast.error)}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" aria-label="Delete" onClick={() => setDeleting(file)}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<FolderOpen className="h-5 w-5" />} title="No files yet" description="Upload your resume to apply faster." />
          )}
          {files.data && (
            <div className="px-4">
              <Pagination page={page} count={files.data.count} onChange={setPage} />
            </div>
          )}
        </Card>
        <Card className="self-start p-5">
          <h2 className="mb-3 font-semibold">Upload a file</h2>
          <FileUpload
            onUploaded={() => {
              toast.success("File uploaded.");
              setPage(1);
              files.reload();
            }}
          />
        </Card>
      </div>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        size="sm"
        title="Delete this file?"
        description="Files you've already sent with an application can't be deleted."
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove} loading={busy}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-700">{deleting?.original_name}</p>
      </Modal>
    </>
  );
}
