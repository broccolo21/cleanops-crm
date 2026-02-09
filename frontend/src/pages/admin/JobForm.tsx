import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../config/api";
import type { Job, JobCreate, Client, Site, PaginatedResponse } from "../../types";

const RECURRENCE_OPTIONS = ["once", "daily", "weekly", "biweekly", "monthly"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function JobForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id && id !== "new");

  const [clients, setClients] = useState<Client[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [form, setForm] = useState<JobCreate>({
    client_id: "",
    site_id: "",
    title: "",
    recurrence: "once",
    start_date: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<PaginatedResponse<Client>>("/clients", { params: { page_size: 200 } }).then(({ data }) => {
      setClients(data.items);
    });
  }, []);

  useEffect(() => {
    if (form.client_id) {
      api.get<PaginatedResponse<Site>>(`/clients/${form.client_id}/sites`, { params: { page_size: 200 } }).then(({ data }) => {
        setSites(data.items);
      });
    } else {
      setSites([]);
    }
  }, [form.client_id]);

  useEffect(() => {
    if (isEdit && id) {
      api.get<Job>(`/jobs/${id}`).then(({ data }) => {
        setForm({
          client_id: data.client_id,
          site_id: data.site_id,
          title: data.title,
          description: data.description ?? undefined,
          recurrence: data.recurrence,
          day_of_week: data.day_of_week ?? undefined,
          preferred_time: data.preferred_time ?? undefined,
          start_date: data.start_date,
          end_date: data.end_date ?? undefined,
        });
      });
    }
  }, [id, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/jobs/${id}`, form);
      } else {
        await api.post("/jobs", form);
      }
      navigate("/admin/jobs");
    } finally {
      setLoading(false);
    }
  };

  const set = (key: keyof JobCreate, value: string | number | undefined) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const showDayOfWeek = form.recurrence === "weekly" || form.recurrence === "biweekly";

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {isEdit ? "Edit Job" : "New Job"}
      </h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-lg shadow">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Client *</label>
            <select
              required
              value={form.client_id}
              onChange={(e) => {
                set("client_id", e.target.value);
                set("site_id", "");
              }}
              className="mt-1 block w-full border rounded px-3 py-2"
            >
              <option value="">Select a client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.company_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Site *</label>
            <select
              required
              value={form.site_id}
              onChange={(e) => set("site_id", e.target.value)}
              disabled={!form.client_id}
              className="mt-1 block w-full border rounded px-3 py-2"
            >
              <option value="">Select a site</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Title *</label>
          <input required value={form.title} onChange={(e) => set("title", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Description</label>
          <textarea value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} rows={3} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Recurrence *</label>
            <select
              required
              value={form.recurrence}
              onChange={(e) => set("recurrence", e.target.value)}
              className="mt-1 block w-full border rounded px-3 py-2"
            >
              {RECURRENCE_OPTIONS.map((r) => (
                <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
              ))}
            </select>
          </div>
          {showDayOfWeek && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Day of Week</label>
              <select
                value={form.day_of_week ?? ""}
                onChange={(e) => set("day_of_week", e.target.value ? Number(e.target.value) : undefined)}
                className="mt-1 block w-full border rounded px-3 py-2"
              >
                <option value="">Select day</option>
                {DAY_NAMES.map((name, i) => (
                  <option key={i} value={i}>{name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Preferred Time</label>
          <input type="time" value={form.preferred_time ?? ""} onChange={(e) => set("preferred_time", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Start Date *</label>
            <input required type="date" value={form.start_date} onChange={(e) => set("start_date", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">End Date</label>
            <input type="date" value={form.end_date ?? ""} onChange={(e) => set("end_date", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50">
            {loading ? "Saving..." : isEdit ? "Update" : "Create"}
          </button>
          <button type="button" onClick={() => navigate("/admin/jobs")} className="px-4 py-2 border rounded hover:bg-gray-50">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
