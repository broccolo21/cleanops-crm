import { useQuery } from "@tanstack/react-query";
import api from "../../config/api";
import { DataTable } from "../../components/DataTable";
import type { Complaint } from "../../types";

export function MyComplaints() {
  const { data, isLoading } = useQuery<Complaint[]>({
    queryKey: ["client-complaints"],
    queryFn: async () => {
      const { data } = await api.get("/client/complaints");
      return data;
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Complaints</h1>
      <DataTable
        loading={isLoading}
        columns={[
          { key: "created_at", header: "Filed", render: (c) => new Date(c.created_at).toLocaleDateString() },
          { key: "reason", header: "Reason", render: (c) => c.reason.length > 80 ? c.reason.slice(0, 80) + "..." : c.reason },
          {
            key: "status",
            header: "Status",
            render: (c) => (
              <span
                className={`px-2 py-1 rounded-full text-xs ${
                  c.status === "resolved"
                    ? "bg-green-100 text-green-800"
                    : c.status === "in_progress"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-red-100 text-red-800"
                }`}
              >
                {c.status}
              </span>
            ),
          },
          {
            key: "admin_notes",
            header: "Response",
            render: (c) => c.admin_notes ? (c.admin_notes.length > 60 ? c.admin_notes.slice(0, 60) + "..." : c.admin_notes) : "—",
          },
        ]}
        data={data ?? []}
      />
    </div>
  );
}
