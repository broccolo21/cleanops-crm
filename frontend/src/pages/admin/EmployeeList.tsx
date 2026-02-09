import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DataTable } from "../../components/DataTable";
import { useList } from "../../hooks/useApi";
import type { Employee, PaginatedResponse } from "../../types";

export function EmployeeList() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useList<Employee>("employees", "/employees", { page, page_size: 20 });

  const resp = data as PaginatedResponse<Employee> | undefined;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
        <button
          onClick={() => navigate("/admin/employees/new")}
          className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700"
        >
          Add Employee
        </button>
      </div>
      <DataTable
        loading={isLoading}
        columns={[
          { key: "employee_code", header: "Code" },
          {
            key: "name",
            header: "Name",
            render: (e) => (
              <span>
                {e.user
                  ? `${e.user.first_name} ${e.user.last_name}`
                  : "—"}
              </span>
            ),
          },
          { key: "phone", header: "Phone" },
          { key: "hire_date", header: "Hire Date" },
          {
            key: "is_active",
            header: "Status",
            render: (e) => (
              <span className={`px-2 py-1 rounded-full text-xs ${e.is_active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                {e.is_active ? "Active" : "Inactive"}
              </span>
            ),
          },
        ]}
        data={resp?.items ?? []}
        onRowClick={(e) => navigate(`/admin/employees/${e.id}`)}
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
