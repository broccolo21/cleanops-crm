import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../../config/api";
import { DataTable } from "../../components/DataTable";
import type { Visit } from "../../types";

export function TodayVisits() {
  const navigate = useNavigate();
  const { data: visits, isLoading } = useQuery<Visit[]>({
    queryKey: ["employee-today-visits"],
    queryFn: async () => {
      const { data } = await api.get("/employee/visits/today");
      return data;
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Today's Visits</h1>
      <DataTable
        loading={isLoading}
        columns={[
          { key: "scheduled_time", header: "Time", render: (v) => v.scheduled_time ?? "—" },
          { key: "job_title", header: "Job", render: (v) => v.job?.title ?? "—" },
          { key: "site", header: "Site", render: (v) => v.job?.site?.name ?? "—" },
          { key: "address", header: "Address", render: (v) => v.job?.site?.address ?? "—" },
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
        ]}
        data={visits ?? []}
        onRowClick={(v) => navigate(`/employee/visit/${v.id}`)}
      />
    </div>
  );
}
