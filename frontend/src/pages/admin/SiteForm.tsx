import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../config/api";
import type { Site, SiteCreate, Client, PaginatedResponse } from "../../types";

export function SiteForm() {
  const { clientId, id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id && id !== "new");

  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>(clientId ?? "");
  const [form, setForm] = useState<SiteCreate>({
    name: "",
    address: "",
    city: "",
    postal_code: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<PaginatedResponse<Client>>("/clients", { params: { page_size: 200 } }).then(({ data }) => {
      setClients(data.items);
    });
  }, []);

  useEffect(() => {
    if (isEdit && id) {
      api.get<Site>(`/sites/${id}`).then(({ data }) => {
        setSelectedClientId(data.client_id);
        setForm({
          name: data.name,
          address: data.address,
          city: data.city,
          postal_code: data.postal_code,
          contact_name: data.contact_name ?? undefined,
          contact_phone: data.contact_phone ?? undefined,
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
        await api.put(`/sites/${id}`, form);
      } else {
        await api.post(`/clients/${selectedClientId}/sites`, form);
      }
      navigate("/admin/sites");
    } finally {
      setLoading(false);
    }
  };

  const set = (key: keyof SiteCreate, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {isEdit ? "Edit Site" : "New Site"}
      </h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-lg shadow">
        <div>
          <label className="block text-sm font-medium text-gray-700">Client *</label>
          <select
            required
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
            disabled={isEdit}
            className="mt-1 block w-full border rounded px-3 py-2"
          >
            <option value="">Select a client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.company_name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Site Name *</label>
          <input required value={form.name} onChange={(e) => set("name", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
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
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Contact Name</label>
            <input value={form.contact_name ?? ""} onChange={(e) => set("contact_name", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Contact Phone</label>
            <input value={form.contact_phone ?? ""} onChange={(e) => set("contact_phone", e.target.value)} className="mt-1 block w-full border rounded px-3 py-2" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Notes</label>
          <textarea value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} rows={3} className="mt-1 block w-full border rounded px-3 py-2" />
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 disabled:opacity-50">
            {loading ? "Saving..." : isEdit ? "Update" : "Create"}
          </button>
          <button type="button" onClick={() => navigate("/admin/sites")} className="px-4 py-2 border rounded hover:bg-gray-50">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
