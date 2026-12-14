"use client";

import { useState } from "react";
import { Plus, Star, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Criterion, Interview, Scorecard } from "@/lib/types";
import { RECOMMENDATIONS } from "@/lib/choices";
import { formatDate } from "@/lib/format";
import { Button, cn, ErrorBox, Field, Input, Modal, Select, Textarea } from "./ui";

const DEFAULT_CRITERIA: Criterion[] = [
  { name: "Technical skills", score: 3, comment: "" },
  { name: "Communication", score: 3, comment: "" },
  { name: "Culture fit", score: 3, comment: "" },
];

export function StarRating({ value, onChange }: { value: number; onChange?: (value: number) => void }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(n)}
          aria-label={`${n} of 5`}
          className={cn(onChange && "cursor-pointer hover:scale-110", "transition")}
        >
          <Star className={cn("h-5 w-5", n <= value ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
        </button>
      ))}
    </div>
  );
}

export function ScorecardForm({
  applicationAlias,
  interviews,
  scorecard,
  onClose,
  onSaved,
}: {
  applicationAlias: string;
  interviews: Interview[];
  scorecard?: Scorecard;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [recommendation, setRecommendation] = useState(scorecard?.recommendation ?? "yes");
  const [comments, setComments] = useState(scorecard?.comments ?? "");
  const [interview, setInterview] = useState(scorecard?.interview ?? "");
  const [criteria, setCriteria] = useState<Criterion[]>(scorecard?.criteria ?? DEFAULT_CRITERIA);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const update = (index: number, patch: Partial<Criterion>) =>
    setCriteria((list) => list.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  const save = async () => {
    setBusy(true);
    setError(null);
    const body = {
      application: applicationAlias,
      interview: interview || null,
      recommendation,
      comments,
      criteria: criteria.filter((item) => item.name.trim()),
    };
    try {
      if (scorecard) await api(`/scorecard-list/${scorecard.alias}/`, { method: "PATCH", body });
      else await api("/scorecard-list/", { method: "POST", body });
      onSaved();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={scorecard ? "Edit scorecard" : "Add scorecard"}
      description="Rate each criterion from 1 to 5. Your team can see scorecards; the candidate can't."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            Save scorecard
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Recommendation" required>
            {(id) => <Select id={id} options={RECOMMENDATIONS} value={recommendation} onChange={(e) => setRecommendation(e.target.value)} />}
          </Field>
          <Field label="For interview">
            {(id) => (
              <Select
                id={id}
                value={interview}
                onChange={(e) => setInterview(e.target.value)}
                placeholder="General (no interview)"
                options={interviews.map((item) => ({ value: item.alias, label: `${item.title} · ${formatDate(item.scheduled_at)}` }))}
              />
            )}
          </Field>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Criteria</p>
          <div className="space-y-3">
            {criteria.map((criterion, index) => (
              <div key={index} className="rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <Input
                    className="min-w-0 flex-1"
                    placeholder="Criterion"
                    value={criterion.name}
                    onChange={(e) => update(index, { name: e.target.value })}
                  />
                  <StarRating value={criterion.score} onChange={(score) => update(index, { score })} />
                  <button
                    onClick={() => setCriteria((list) => list.filter((_, i) => i !== index))}
                    disabled={criteria.length === 1}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                    aria-label="Remove criterion"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <Input
                  className="mt-2"
                  placeholder="Comment (optional)"
                  value={criterion.comment}
                  onChange={(e) => update(index, { comment: e.target.value })}
                />
              </div>
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={() => setCriteria((list) => [...list, { name: "", score: 3, comment: "" }])}
          >
            <Plus className="h-4 w-4" /> Add criterion
          </Button>
        </div>

        <Field label="Overall comments">
          {(id) => <Textarea id={id} rows={3} value={comments} onChange={(e) => setComments(e.target.value)} />}
        </Field>
        <ErrorBox error={error} />
      </div>
    </Modal>
  );
}
