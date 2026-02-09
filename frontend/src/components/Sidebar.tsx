import { NavLink } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const adminLinks = [
  { to: "/admin/clients", label: "Clients" },
  { to: "/admin/sites", label: "Sites" },
  { to: "/admin/employees", label: "Employees" },
  { to: "/admin/jobs", label: "Jobs" },
  { to: "/admin/visits", label: "Visits" },
  { to: "/admin/complaints", label: "Complaints" },
];

const employeeLinks = [
  { to: "/employee/today", label: "Today's Visits" },
];

const clientLinks = [
  { to: "/client/visits", label: "My Visits" },
  { to: "/client/complaints", label: "My Complaints" },
];

export function Sidebar() {
  const { role, user, logout } = useAuth();

  const links =
    role === "admin"
      ? adminLinks
      : role === "employee"
        ? employeeLinks
        : clientLinks;

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col min-h-screen">
      <div className="p-4 border-b border-gray-700">
        <h1 className="text-lg font-bold">CleanOps CRM</h1>
        <p className="text-sm text-gray-400 mt-1">
          {user?.first_name} {user?.last_name}
        </p>
        <span className="inline-block mt-1 px-2 py-0.5 text-xs rounded bg-primary-600">
          {role}
        </span>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `block px-3 py-2 rounded text-sm ${
                isActive
                  ? "bg-primary-700 text-white"
                  : "text-gray-300 hover:bg-gray-800"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-700">
        <button
          onClick={logout}
          className="w-full px-3 py-2 text-sm text-gray-300 hover:bg-gray-800 rounded"
        >
          Logout
        </button>
      </div>
    </aside>
  );
}
