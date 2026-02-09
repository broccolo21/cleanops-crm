import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../config/api";
import type { Employee, EmployeeCreate } from "../../types";

export function EmployeeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id && id !== "new");

  const [form, setForm] = useState<EmployeeCreate>({
    user_id: "",
    employee_code: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      api.get<Employee>(`/employees/${id}`).then(({ data }) => {
        setForm({
          user_id: data.user_id,
          employee_code: data.employee_code,
          phone: data.phone ?? undefined,
          hire_date: data.hire_date ?? undefined,
          notes: data.notes ?? undefined,
        });
      });
    }
  }, [id, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/employees/${id}`, form);
      } else {
        await api.post("/employees", form);
      }
      navigate("/admin/employees");
    } finally {
      setLoading(false);
    }
  };

  const set = (key: keyof EmployeeCreate, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {isEdit ? "Edit Employee" : "New Employee"}
      </h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-lg shadow">
        <div>
          <label className="block text-sm font-medium text-gray-700">User ID *</label>
          <input required value={form.user_id} onChange={(e) => set("user_id", e.target.value)} disabled={isEdit} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Employee Code *</label>
          <input required value={form.employee_code} onChange={(e) => set("employee_code", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Phone</label>
          <input value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Hire Date</label>
          <input type="date" value={form.hire_date ?? ""} onChange={(e) => set("hire_date", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Notes</label>
          <textarea value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} rows={3} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50">
            {loading ? "Saving..." : isEdit ? "Update" : "Create"}
          </button>
          <button type="button" onClick={() => navigate("/admin/employees")} className="px-4 py-2 border rounded hover:bg-gray-50">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
