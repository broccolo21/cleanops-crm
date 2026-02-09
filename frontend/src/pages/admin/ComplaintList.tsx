import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DataTable } from "../../components/DataTable";
import { useList } from "../../hooks/useApi";
import type { Complaint, PaginatedResponse } from "../../types";

const STATUS_STYLES: Record<string, string> = {
  open: "bg-red-100 text-red-800",
  in_progress: "bg-yellow-100 text-yellow-800",
  resolved: "bg-green-100 text-green-800",
};

export function ComplaintList() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useList<Complaint>("complaints", "/complaints", { page, page_size: 20 });

  const resp = data as PaginatedResponse<Complaint> | undefined;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Complaints</h1>
      </div>
      <DataTable
        loading={isLoading}
        columns={[
          {
            key: "created_at",
            header: "Created",
            render: (c) => <span>{new Date(c.created_at).toLocaleDateString()}</span>,
          },
          {
            key: "client",
            header: "Client",
            render: (c) => <span>{c.client?.company_name ?? "—"}</span>,
          },
          {
            key: "visit",
            header: "Visit Date",
            render: (c) => <span>{c.visit?.scheduled_date ?? "—"}</span>,
          },
          {
            key: "status",
            header: "Status",
            render: (c) => (
              <span className={`px-2 py-1 rounded-full text-xs ${STATUS_STYLES[c.status] ?? "bg-gray-100 text-gray-800"}`}>
                {c.status.replace("_", " ")}
              </span>
            ),
          },
          {
            key: "reason",
            header: "Reason",
            render: (c) => (
              <span title={c.reason}>
                {c.reason.length > 60 ? c.reason.slice(0, 60) + "..." : c.reason}
              </span>
            ),
          },
        ]}
        data={resp?.items ?? []}
        onRowClick={(c) => navigate(`/admin/complaints/${c.id}`)}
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
