import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./providers/AuthProvider";
import { useAuth } from "./hooks/useAuth";
import { AppShell } from "./components/AppShell";
import { ProtectedRoute } from "./components/ProtectedRoute";

// Admin pages
import { ClientList } from "./pages/admin/ClientList";
import { ClientForm } from "./pages/admin/ClientForm";
import { SiteList } from "./pages/admin/SiteList";
import { SiteForm } from "./pages/admin/SiteForm";
import { EmployeeList } from "./pages/admin/EmployeeList";
import { EmployeeForm } from "./pages/admin/EmployeeForm";
import { JobList } from "./pages/admin/JobList";
import { JobForm } from "./pages/admin/JobForm";
import { VisitList } from "./pages/admin/VisitList";
import { VisitForm } from "./pages/admin/VisitForm";
import { ComplaintList } from "./pages/admin/ComplaintList";
import { ComplaintDetail } from "./pages/admin/ComplaintDetail";

// Employee pages
import { TodayVisits } from "./pages/employee/TodayVisits";
import { VisitWorkflow } from "./pages/employee/VisitWorkflow";

// Client pages
import { MyVisits } from "./pages/client/MyVisits";
import { VisitDetail } from "./pages/client/VisitDetail";
import { NewComplaint } from "./pages/client/NewComplaint";
import { MyComplaints } from "./pages/client/MyComplaints";

import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

function RoleRedirect() {
  const { role } = useAuth();
  if (role === "admin") return <Navigate to="/admin/clients" replace />;
  if (role === "employee") return <Navigate to="/employee/today" replace />;
  if (role === "client") return <Navigate to="/client/visits" replace />;
  return <Navigate to="/admin/clients" replace />;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<RoleRedirect />} />

              {/* Admin routes */}
              <Route path="admin/clients" element={<ProtectedRoute roles={["admin"]}><ClientList /></ProtectedRoute>} />
              <Route path="admin/clients/new" element={<ProtectedRoute roles={["admin"]}><ClientForm /></ProtectedRoute>} />
              <Route path="admin/clients/:id" element={<ProtectedRoute roles={["admin"]}><ClientForm /></ProtectedRoute>} />
              <Route path="admin/sites" element={<ProtectedRoute roles={["admin"]}><SiteList /></ProtectedRoute>} />
              <Route path="admin/sites/new" element={<ProtectedRoute roles={["admin"]}><SiteForm /></ProtectedRoute>} />
              <Route path="admin/sites/:id" element={<ProtectedRoute roles={["admin"]}><SiteForm /></ProtectedRoute>} />
              <Route path="admin/clients/:clientId/sites/new" element={<ProtectedRoute roles={["admin"]}><SiteForm /></ProtectedRoute>} />
              <Route path="admin/employees" element={<ProtectedRoute roles={["admin"]}><EmployeeList /></ProtectedRoute>} />
              <Route path="admin/employees/new" element={<ProtectedRoute roles={["admin"]}><EmployeeForm /></ProtectedRoute>} />
              <Route path="admin/employees/:id" element={<ProtectedRoute roles={["admin"]}><EmployeeForm /></ProtectedRoute>} />
              <Route path="admin/jobs" element={<ProtectedRoute roles={["admin"]}><JobList /></ProtectedRoute>} />
              <Route path="admin/jobs/new" element={<ProtectedRoute roles={["admin"]}><JobForm /></ProtectedRoute>} />
              <Route path="admin/jobs/:id" element={<ProtectedRoute roles={["admin"]}><JobForm /></ProtectedRoute>} />
              <Route path="admin/visits" element={<ProtectedRoute roles={["admin"]}><VisitList /></ProtectedRoute>} />
              <Route path="admin/visits/new" element={<ProtectedRoute roles={["admin"]}><VisitForm /></ProtectedRoute>} />
              <Route path="admin/visits/:id" element={<ProtectedRoute roles={["admin"]}><VisitForm /></ProtectedRoute>} />
              <Route path="admin/complaints" element={<ProtectedRoute roles={["admin"]}><ComplaintList /></ProtectedRoute>} />
              <Route path="admin/complaints/:id" element={<ProtectedRoute roles={["admin"]}><ComplaintDetail /></ProtectedRoute>} />

              {/* Employee routes */}
              <Route path="employee/today" element={<ProtectedRoute roles={["employee"]}><TodayVisits /></ProtectedRoute>} />
              <Route path="employee/visit/:id" element={<ProtectedRoute roles={["employee"]}><VisitWorkflow /></ProtectedRoute>} />

              {/* Client routes */}
              <Route path="client/visits" element={<ProtectedRoute roles={["client"]}><MyVisits /></ProtectedRoute>} />
              <Route path="client/visit/:id" element={<ProtectedRoute roles={["client"]}><VisitDetail /></ProtectedRoute>} />
              <Route path="client/visit/:visitId/complaint" element={<ProtectedRoute roles={["client"]}><NewComplaint /></ProtectedRoute>} />
              <Route path="client/complaints" element={<ProtectedRoute roles={["client"]}><MyComplaints /></ProtectedRoute>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
