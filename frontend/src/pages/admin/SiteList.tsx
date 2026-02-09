import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { DataTable } from "../../components/DataTable";
import { useList } from "../../hooks/useApi";
import api from "../../config/api";
import type { Site, Client, PaginatedResponse } from "../../types";

export function SiteList() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [clientId, setClientId] = useState<string>("");
  const [clients, setClients] = useState<Client[]>([]);

  useEffect(() => {
    api.get<PaginatedResponse<Client>>("/clients", { params: { page_size: 200 } }).then(({ data }) => {
      setClients(data.items);
    });
  }, []);

  const { data, isLoading } = useList<Site>(
    "sites",
    clientId ? `/clients/${clientId}/sites` : "/sites",
    { page, page_size: 20 }
  );

  const resp = data as PaginatedResponse<Site> | undefined;

  const getClientName = (clientIdVal: string) => {
    const client = clients.find((c) => c.id === clientIdVal);
    return client?.company_name ?? clientIdVal;
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Sites</h1>
        <button
          onClick={() => navigate("/admin/sites/new")}
          className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700"
        >
          Add Site
        </button>
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Filter by Client</label>
        <select
          value={clientId}
          onChange={(e) => { setClientId(e.target.value); setPage(1); }}
          className="border rounded px-3 py-2 w-64"
        >
          <option value="">All Clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.company_name}</option>
          ))}
        </select>
      </div>
      <DataTable
        loading={isLoading}
        columns={[
          { key: "name", header: "Name" },
          { key: "address", header: "Address" },
          { key: "city", header: "City" },
          {
            key: "client_id",
            header: "Client",
            render: (s) => <span>{getClientName(s.client_id)}</span>,
          },
          {
            key: "is_active",
            header: "Status",
            render: (s) => (
              <span className={`px-2 py-1 rounded-full text-xs ${s.is_active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                {s.is_active ? "Active" : "Inactive"}
              </span>
            ),
          },
        ]}
        data={resp?.items ?? []}
        onRowClick={(s) => navigate(`/admin/sites/${s.client_id}/${s.id}`)}
      />
      {resp && resp.pages > 1 && (
        <div className="mt-4 flex gap-2 justify-center">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 border rounded disabled:opacity-50">Prev</button>
          <span className="px-3 py-1">Page {page} of {resp.pages}</span>
          <button disabled={page >= resp.pages} onClick={() => setPage(page + 1)} className="px-3 py-1 border rounded disabled:opacity-50">Next</button>
        </div>
      )}
    </div>
  );
}
