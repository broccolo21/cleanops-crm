import { useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../../config/api";
import { ImageUpload } from "../../components/ImageUpload";
import { SignatureCanvas } from "../../components/SignatureCanvas";
import type { Visit } from "../../types";

type Step = "overview" | "before" | "after" | "signature" | "complete";

export function VisitWorkflow() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("overview");
  const [loading, setLoading] = useState(false);
  const [beforeFiles, setBeforeFiles] = useState<File[]>([]);
  const [afterFiles, setAfterFiles] = useState<File[]>([]);
  const [absentReason, setAbsentReason] = useState("");
  const [showAbsent, setShowAbsent] = useState(false);

  const { data: visit, isLoading } = useQuery<Visit>({
    queryKey: ["visit", id],
    queryFn: async () => {
      const { data } = await api.get(`/visits/${id}`);
      return data;
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["visit", id] });

  const handleStart = async () => {
    setLoading(true);
    try {
      await api.post(`/visits/${id}/start`);
      refresh();
      setStep("before");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadBefore = async () => {
    if (beforeFiles.length === 0) return;
    setLoading(true);
    const form = new FormData();
    beforeFiles.forEach((f) => form.append("files", f));
    try {
      await api.post(`/visits/${id}/evidence/before`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      refresh();
      setStep("after");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadAfter = async () => {
    if (afterFiles.length === 0) return;
    setLoading(true);
    const form = new FormData();
    afterFiles.forEach((f) => form.append("files", f));
    try {
      await api.post(`/visits/${id}/evidence/after`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      refresh();
      setStep("signature");
    } finally {
      setLoading(false);
    }
  };

  const handleSignature = useCallback(
    async (blob: Blob) => {
      setLoading(true);
      const form = new FormData();
      form.append("file", blob, "signature.png");
      try {
        await api.post(`/visits/${id}/signature`, form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        refresh();
        setStep("complete");
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  const handleAbsent = async () => {
    setLoading(true);
    try {
      await api.post(`/visits/${id}/absent`, { reason: absentReason });
      refresh();
      setStep("complete");
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      await api.post(`/visits/${id}/complete`);
      refresh();
      navigate("/employee/today");
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!visit) return <p>Visit not found</p>;

  const stepLabels: Record<Step, string> = {
    overview: "Overview",
    before: "Before Photos",
    after: "After Photos",
    signature: "Signature",
    complete: "Complete",
  };

  return (
    <div className="max-w-2xl">
      {/* Progress bar */}
      <div className="flex gap-1 mb-6">
        {(Object.keys(stepLabels) as Step[]).map((s) => (
          <div
            key={s}
            className={`flex-1 h-2 rounded ${
              s === step
                ? "bg-primary-600"
                : (Object.keys(stepLabels) as Step[]).indexOf(s) <
                    (Object.keys(stepLabels) as Step[]).indexOf(step)
                  ? "bg-primary-300"
                  : "bg-gray-200"
            }`}
          />
        ))}
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        {/* Visit info header */}
        <div className="mb-6 pb-4 border-b">
          <h1 className="text-xl font-bold text-gray-900">{visit.job?.title ?? "Visit"}</h1>
          <p className="text-gray-600 text-sm mt-1">
            {visit.job?.site?.name} — {visit.job?.site?.address}
          </p>
          <p className="text-gray-500 text-sm">
            {visit.scheduled_date} {visit.scheduled_time ? `at ${visit.scheduled_time}` : ""}
          </p>
          <span
            className={`inline-block mt-2 px-2 py-1 rounded-full text-xs ${
              visit.status === "completed"
                ? "bg-green-100 text-green-800"
                : visit.status === "in_progress"
                  ? "bg-yellow-100 text-yellow-800"
                  : "bg-blue-100 text-blue-800"
            }`}
          >
            {visit.status}
          </span>
        </div>

        {/* Steps */}
        {step === "overview" && (
          <div>
            <h2 className="text-lg font-semibold mb-4">{stepLabels[step]}</h2>
            {visit.status === "scheduled" ? (
              <button
                onClick={handleStart}
                disabled={loading}
                className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50"
              >
                {loading ? "Starting..." : "Start Visit"}
              </button>
            ) : visit.status === "in_progress" ? (
              <div className="space-y-2">
                <p className="text-sm text-gray-600">Visit in progress. Continue with evidence collection.</p>
                <button onClick={() => setStep("before")} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700">
                  Continue
                </button>
              </div>
            ) : (
              <p className="text-gray-600">This visit is {visit.status}.</p>
            )}
          </div>
        )}

        {step === "before" && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">{stepLabels[step]}</h2>
            <ImageUpload label="Upload 2 before photos" maxFiles={2} onFiles={setBeforeFiles} />
            <button
              onClick={handleUploadBefore}
              disabled={loading || beforeFiles.length === 0}
              className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50"
            >
              {loading ? "Uploading..." : "Upload & Continue"}
            </button>
          </div>
        )}

        {step === "after" && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">{stepLabels[step]}</h2>
            <ImageUpload label="Upload 2 after photos" maxFiles={2} onFiles={setAfterFiles} />
            <button
              onClick={handleUploadAfter}
              disabled={loading || afterFiles.length === 0}
              className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50"
            >
              {loading ? "Uploading..." : "Upload & Continue"}
            </button>
          </div>
        )}

        {step === "signature" && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">{stepLabels[step]}</h2>
            {!showAbsent ? (
              <>
                <SignatureCanvas onSave={handleSignature} />
                <div className="pt-2">
                  <button
                    onClick={() => setShowAbsent(true)}
                    className="text-sm text-gray-500 underline"
                  >
                    Client absent?
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">Reason for absence</label>
                <textarea
                  value={absentReason}
                  onChange={(e) => setAbsentReason(e.target.value)}
                  rows={3}
                  className="block w-full border rounded px-3 py-2"
                  placeholder="Describe why the client is absent..."
                />
                <div className="flex gap-2">
                  <button
                    onClick={handleAbsent}
                    disabled={loading || !absentReason.trim()}
                    className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:opacity-50"
                  >
                    {loading ? "Saving..." : "Mark Absent"}
                  </button>
                  <button onClick={() => setShowAbsent(false)} className="px-4 py-2 border rounded hover:bg-gray-50">
                    Back to Signature
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {step === "complete" && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Ready to Complete</h2>
            <p className="text-sm text-gray-600">
              All evidence has been collected. Click below to generate the evidence pack and complete the visit.
            </p>
            <button
              onClick={handleComplete}
              disabled={loading}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? "Generating evidence pack..." : "Complete Visit"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
