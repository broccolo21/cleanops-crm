import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../config/api";
import type { Complaint, ComplaintUpdate } from "../../types";

const STATUS_STYLES: Record<string, string> = {
  open: "bg-red-100 text-red-800",
  in_progress: "bg-yellow-100 text-yellow-800",
  resolved: "bg-green-100 text-green-800",
};

export function ComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [form, setForm] = useState<ComplaintUpdate>({
    status: "",
    admin_notes: "",
    follow_up_date: "",
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id) {
      setLoading(true);
      api.get<Complaint>(`/complaints/${id}`).then(({ data }) => {
        setComplaint(data);
        setForm({
          status: data.status,
          admin_notes: data.admin_notes ?? "",
          follow_up_date: data.follow_up_date ?? "",
        });
      }).finally(() => setLoading(false));
    }
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body: ComplaintUpdate = {
        status: form.status,
        admin_notes: form.admin_notes || undefined,
        follow_up_date: form.follow_up_date || undefined,
      };
      const { data } = await api.put<Complaint>(`/complaints/${id}`, body);
      setComplaint(data);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !complaint) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Complaint Detail</h1>
        <button onClick={() => navigate("/admin/complaints")} className="px-4 py-2 border rounded hover:bg-gray-50">
          Back to List
        </button>
      </div>

      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Complaint Info</h2>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <span className="text-sm font-medium text-gray-500">Status</span>
            <div className="mt-1">
              <span className={`px-2 py-1 rounded-full text-xs ${STATUS_STYLES[complaint.status] ?? "bg-gray-100 text-gray-800"}`}>
                {complaint.status.replace("_", " ")}
              </span>
            </div>
          </div>
          <div>
            <span className="text-sm font-medium text-gray-500">Created</span>
            <p className="mt-1 text-sm text-gray-900">{new Date(complaint.created_at).toLocaleString()}</p>
          </div>
          <div>
            <span className="text-sm font-medium text-gray-500">Client</span>
            <p className="mt-1 text-sm text-gray-900">{complaint.client?.company_name ?? "—"}</p>
          </div>
          <div>
            <span className="text-sm font-medium text-gray-500">Visit Date</span>
            <p className="mt-1 text-sm text-gray-900">{complaint.visit?.scheduled_date ?? "—"}</p>
          </div>
        </div>
        <div className="mb-4">
          <span className="text-sm font-medium text-gray-500">Reason</span>
          <p className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{complaint.reason}</p>
        </div>

        {complaint.visit && (
          <div className="mb-4">
            <span className="text-sm font-medium text-gray-500">Visit Details</span>
            <div className="mt-1 text-sm text-gray-900">
              <p>Job: {complaint.visit.job?.title ?? "—"}</p>
              <p>Employee: {complaint.visit.employee?.user ? `${complaint.visit.employee.user.first_name} ${complaint.visit.employee.user.last_name}` : complaint.visit.employee?.employee_code ?? "—"}</p>
              <p>Time: {complaint.visit.scheduled_time ?? "—"}</p>
              <p>Visit Status: {complaint.visit.status.replace("_", " ")}</p>
            </div>
          </div>
        )}

        {complaint.media && complaint.media.length > 0 && (
          <div>
            <span className="text-sm font-medium text-gray-500">Media</span>
            <div className="mt-2 grid grid-cols-3 gap-4">
              {complaint.media.map((m) => (
                <div key={m.id} className="border rounded overflow-hidden">
                  <img
                    src={`/api/v1/media/${m.storage_key}`}
                    alt={m.original_filename}
                    className="w-full h-32 object-cover"
                  />
                  <p className="p-1 text-xs text-gray-500 truncate">{m.original_filename}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-lg shadow">
        <h2 className="text-lg font-semibold text-gray-900">Update Complaint</h2>
        <div>
          <label className="block text-sm font-medium text-gray-700">Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
            className="mt-1 block w-full border rounded px-3 py-2"
          >
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Admin Notes</label>
          <textarea
            value={form.admin_notes ?? ""}
            onChange={(e) => setForm((prev) => ({ ...prev, admin_notes: e.target.value }))}
            rows={4}
            className="mt-1 block w-full border rounded px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Follow-up Date</label>
          <input
            type="date"
            value={form.follow_up_date ?? ""}
            onChange={(e) => setForm((prev) => ({ ...prev, follow_up_date: e.target.value }))}
            className="mt-1 block w-full border rounded px-3 py-2"
          />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50">
            {saving ? "Saving..." : "Update"}
          </button>
          <button type="button" onClick={() => navigate("/admin/complaints")} className="px-4 py-2 border rounded hover:bg-gray-50">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
