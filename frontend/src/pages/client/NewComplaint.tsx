import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ImageUpload } from "../../components/ImageUpload";
import api from "../../config/api";

export function NewComplaint() {
  const { visitId } = useParams();
  const navigate = useNavigate();
  const [reason, setReason] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    setLoading(true);
    setError("");

    const form = new FormData();
    form.append("reason", reason);
    files.forEach((f) => form.append("files", f));

    try {
      await api.post(`/visits/${visitId}/complaints`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      navigate("/client/complaints");
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : undefined;
      setError(msg ?? "Failed to submit complaint. The 24-hour window may have passed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">File a Complaint</h1>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Reason for complaint *
          </label>
          <textarea
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={5}
            className="mt-1 block w-full border rounded px-3 py-2"
            placeholder="Describe the issue in detail..."
          />
        </div>

        <ImageUpload
          label="Supporting photos (up to 2)"
          maxFiles={2}
          onFiles={setFiles}
        />

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading || !reason.trim()}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Complaint"}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2 border rounded hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
