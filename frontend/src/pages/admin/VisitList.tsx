import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { DataTable } from "../../components/DataTable";
import { useList } from "../../hooks/useApi";
import api from "../../config/api";
import type { Visit, Employee, PaginatedResponse } from "../../types";

const STATUS_STYLES: Record<string, string> = {
  scheduled: "bg-yellow-100 text-yellow-800",
  in_progress: "bg-yellow-100 text-yellow-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

export function VisitList() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [employeeId, setEmployeeId] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [employees, setEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    api.get<PaginatedResponse<Employee>>("/employees", { params: { page_size: 200 } }).then(({ data }) => {
      setEmployees(data.items);
    });
  }, []);

  const params: Record<string, unknown> = { page, page_size: 20 };
  if (employeeId) params.employee_id = employeeId;
  if (status) params.status = status;
  if (dateFrom) params.date_from = dateFrom;
  if (dateTo) params.date_to = dateTo;

  const { data, isLoading } = useList<Visit>("visits", "/visits", params);

  const resp = data as PaginatedResponse<Visit> | undefined;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Visits</h1>
        <button
          onClick={() => navigate("/admin/visits/new")}
          className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700"
        >
          Schedule Visit
        </button>
      </div>
      <div className="mb-4 grid grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
          <select
            value={employeeId}
            onChange={(e) => { setEmployeeId(e.target.value); setPage(1); }}
            className="border rounded px-3 py-2 w-full"
          >
            <option value="">All Employees</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.user ? `${emp.user.first_name} ${emp.user.last_name}` : emp.employee_code}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="border rounded px-3 py-2 w-full"
          >
            <option value="">All</option>
            <option value="scheduled">Scheduled</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="border rounded px-3 py-2 w-full"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="border rounded px-3 py-2 w-full"
          />
        </div>
      </div>
      <DataTable
        loading={isLoading}
        columns={[
          { key: "scheduled_date", header: "Date" },
          { key: "scheduled_time", header: "Time" },
          {
            key: "job",
            header: "Job",
            render: (v) => <span>{v.job?.title ?? "—"}</span>,
          },
          {
            key: "employee",
            header: "Employee",
            render: (v) => (
              <span>
                {v.employee?.user
                  ? `${v.employee.user.first_name} ${v.employee.user.last_name}`
                  : v.employee?.employee_code ?? "—"}
              </span>
            ),
          },
          {
            key: "status",
            header: "Status",
            render: (v) => (
              <span className={`px-2 py-1 rounded-full text-xs ${STATUS_STYLES[v.status] ?? "bg-gray-100 text-gray-800"}`}>
                {v.status.replace("_", " ")}
              </span>
            ),
          },
        ]}
        data={resp?.items ?? []}
        onRowClick={(v) => navigate(`/admin/visits/${v.id}`)}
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
