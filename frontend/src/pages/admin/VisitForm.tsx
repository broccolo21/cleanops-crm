import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../config/api";
import type { Visit, Job, Employee, PaginatedResponse } from "../../types";

interface VisitFormData {
  job_id: string;
  employee_id: string;
  scheduled_date: string;
  scheduled_time: string;
  notes: string;
}

export function VisitForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id && id !== "new");

  const [jobs, setJobs] = useState<Job[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState<VisitFormData>({
    job_id: "",
    employee_id: "",
    scheduled_date: "",
    scheduled_time: "",
    notes: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<PaginatedResponse<Job>>("/jobs", { params: { page_size: 200 } }).then(({ data }) => {
      setJobs(data.items);
    });
    api.get<PaginatedResponse<Employee>>("/employees", { params: { page_size: 200 } }).then(({ data }) => {
      setEmployees(data.items);
    });
  }, []);

  useEffect(() => {
    if (isEdit && id) {
      api.get<Visit>(`/visits/${id}`).then(({ data }) => {
        setForm({
          job_id: data.job_id,
          employee_id: data.employee_id,
          scheduled_date: data.scheduled_date,
          scheduled_time: data.scheduled_time ?? "",
          notes: data.notes ?? "",
        });
      });
    }
  }, [id, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/visits/${id}`, {
          employee_id: form.employee_id,
          scheduled_date: form.scheduled_date,
          scheduled_time: form.scheduled_time || undefined,
          notes: form.notes || undefined,
        });
      } else {
        const { job_id, ...body } = form;
        await api.post(`/jobs/${job_id}/visits`, {
          employee_id: body.employee_id,
          scheduled_date: body.scheduled_date,
          scheduled_time: body.scheduled_time || undefined,
          notes: body.notes || undefined,
        });
      }
      navigate("/admin/visits");
    } finally {
      setLoading(false);
    }
  };

  const set = (key: keyof VisitFormData, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {isEdit ? "Edit Visit" : "Schedule Visit"}
      </h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-lg shadow">
        <div>
          <label className="block text-sm font-medium text-gray-700">Job *</label>
          <select
            required
            value={form.job_id}
            onChange={(e) => set("job_id", e.target.value)}
            disabled={isEdit}
            className="mt-1 block w-full border rounded px-3 py-2"
          >
            <option value="">Select a job</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Employee *</label>
          <select
            required
            value={form.employee_id}
            onChange={(e) => set("employee_id", e.target.value)}
            className="mt-1 block w-full border rounded px-3 py-2"
          >
            <option value="">Select an employee</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.user ? `${emp.user.first_name} ${emp.user.last_name}` : emp.employee_code}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Scheduled Date *</label>
            <input required type="date" value={form.scheduled_date} onChange={(e) => set("scheduled_date", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Scheduled Time</label>
            <input type="time" value={form.scheduled_time} onChange={(e) => set("scheduled_time", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Notes</label>
          <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50">
            {loading ? "Saving..." : isEdit ? "Update" : "Schedule"}
          </button>
          <button type="button" onClick={() => navigate("/admin/visits")} className="px-4 py-2 border rounded hover:bg-gray-50">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
