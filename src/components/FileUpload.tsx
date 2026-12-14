"use client";

import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { api } from "@/lib/api";
import type { CandidateFile } from "@/lib/types";
import { FILE_TYPES } from "@/lib/choices";
import { Button, ErrorBox, Select } from "./ui";

const MAX_SIZE = 5 * 1024 * 1024;

/** Uploads a private file (resume etc.) to /file-list/. */
export function FileUpload({
  fixedType,
  onUploaded,
}: {
  fixedType?: string;
  onUploaded: (file: CandidateFile) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [fileType, setFileType] = useState(fixedType ?? "resume");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  // Resumes and cover letters are documents; other types may also be images.
  const accept =
    fileType === "resume" || fileType === "cover_letter" ? ".pdf,.doc,.docx" : ".pdf,.doc,.docx,.png,.jpg,.jpeg";

  const upload = async () => {
    if (!file) return;
    if (file.size > MAX_SIZE) {
      setError("The file must be 5 MB or smaller.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("file_type", fileType);
      const created = await api<CandidateFile>("/file-list/", { method: "POST", body: form });
      setFile(null);
      if (input.current) input.current.value = "";
      onUploaded(created);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {!fixedType && <Select options={FILE_TYPES} value={fileType} onChange={(e) => setFileType(e.target.value)} />}
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center hover:border-brand-400 hover:bg-brand-50/40">
        <UploadCloud className="h-7 w-7 text-slate-400" />
        <span className="mt-2 text-sm font-medium text-slate-700">
          {file ? file.name : "Choose a file"}
        </span>
        <span className="text-xs text-slate-500">
          {accept.replace(/\./g, "").toUpperCase().replace(/,/g, ", ")} · up to 5 MB
        </span>
        <input
          ref={input}
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </label>
      <ErrorBox error={error} />
      <Button onClick={upload} disabled={!file} loading={busy} className="w-full">
        Upload
      </Button>
    </div>
  );
}
