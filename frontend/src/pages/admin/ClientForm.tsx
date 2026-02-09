import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../config/api";
import type { Client, ClientCreate } from "../../types";

export function ClientForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id && id !== "new");

  const [form, setForm] = useState<ClientCreate>({
    company_name: "",
    address: "",
    city: "",
    postal_code: "",
    email: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      api.get<Client>(`/clients/${id}`).then(({ data }) => {
        setForm({
          company_name: data.company_name,
          vat_number: data.vat_number ?? undefined,
          address: data.address,
          city: data.city,
          postal_code: data.postal_code,
          phone: data.phone ?? undefined,
          email: data.email,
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
        await api.put(`/clients/${id}`, form);
      } else {
        await api.post("/clients", form);
      }
      navigate("/admin/clients");
    } finally {
      setLoading(false);
    }
  };

  const set = (key: keyof ClientCreate, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {isEdit ? "Edit Client" : "New Client"}
      </h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-lg shadow">
        <div>
          <label className="block text-sm font-medium text-gray-700">Company Name *</label>
          <input required value={form.company_name} onChange={(e) => set("company_name", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email *</label>
            <input required type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">VAT Number</label>
            <input value={form.vat_number ?? ""} onChange={(e) => set("vat_number", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Address *</label>
          <input required value={form.address} onChange={(e) => set("address", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">City *</label>
            <input required value={form.city} onChange={(e) => set("city", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Postal Code *</label>
            <input required value={form.postal_code} onChange={(e) => set("postal_code", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Phone</label>
          <input value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Notes</label>
          <textarea value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} rows={3} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50">
            {loading ? "Saving..." : isEdit ? "Update" : "Create"}
          </button>
          <button type="button" onClick={() => navigate("/admin/clients")} className="px-4 py-2 border rounded hover:bg-gray-50">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
