import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DataTable } from "../../components/DataTable";
import { useList } from "../../hooks/useApi";
import type { Job, PaginatedResponse } from "../../types";

export function JobList() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useList<Job>("jobs", "/jobs", { page, page_size: 20 });

  const resp = data as PaginatedResponse<Job> | undefined;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
        <button
          onClick={() => navigate("/admin/jobs/new")}
          className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700"
        >
          Add Job
        </button>
      </div>
      <DataTable
        loading={isLoading}
        columns={[
          { key: "title", header: "Title" },
          {
            key: "client",
            header: "Client",
            render: (j) => <span>{j.client?.company_name ?? "—"}</span>,
          },
          {
            key: "site",
            header: "Site",
            render: (j) => <span>{j.site?.name ?? "—"}</span>,
          },
          { key: "recurrence", header: "Recurrence" },
          { key: "start_date", header: "Start Date" },
          {
            key: "is_active",
            header: "Status",
            render: (j) => (
              <span className={`px-2 py-1 rounded-full text-xs ${j.is_active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                {j.is_active ? "Active" : "Inactive"}
              </span>
            ),
          },
        ]}
        data={resp?.items ?? []}
        onRowClick={(j) => navigate(`/admin/jobs/${j.id}`)}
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
