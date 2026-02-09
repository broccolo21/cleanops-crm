import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../../config/api";
import { DataTable } from "../../components/DataTable";
import type { Visit } from "../../types";

export function MyVisits() {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery<Visit[]>({
    queryKey: ["client-visits"],
    queryFn: async () => {
      const { data } = await api.get("/client/visits");
      return data;
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Visits</h1>
      <DataTable
        loading={isLoading}
        columns={[
          { key: "scheduled_date", header: "Date" },
          { key: "scheduled_time", header: "Time", render: (v) => v.scheduled_time ?? "—" },
          { key: "job_title", header: "Job", render: (v) => v.job?.title ?? "—" },
          { key: "site", header: "Site", render: (v) => v.job?.site?.name ?? "—" },
          {
            key: "status",
            header: "Status",
            render: (v) => (
              <span
                className={`px-2 py-1 rounded-full text-xs ${
                  v.status === "completed"
                    ? "bg-green-100 text-green-800"
                    : v.status === "in_progress"
                      ? "bg-yellow-100 text-yellow-800"
                      : v.status === "cancelled"
                        ? "bg-red-100 text-red-800"
                        : "bg-blue-100 text-blue-800"
                }`}
              >
                {v.status}
              </span>
            ),
          },
          {
            key: "actions",
            header: "Evidence",
            render: (v) =>
              v.status === "completed" ? (
                <div className="flex gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(`/api/v1/visits/${v.id}/evidence/pdf`, "_blank");
                    }}
                    className="text-xs text-primary-600 hover:underline"
                  >
                    PDF
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(`/api/v1/visits/${v.id}/evidence/zip`, "_blank");
                    }}
                    className="text-xs text-primary-600 hover:underline"
                  >
                    ZIP
                  </button>
                </div>
              ) : (
                <span className="text-xs text-gray-400">—</span>
              ),
          },
        ]}
        data={data ?? []}
        onRowClick={(v) => navigate(`/client/visit/${v.id}`)}
      />
    </div>
  );
}
