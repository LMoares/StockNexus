import { createBrowserRouter, Navigate, Outlet, RouterProvider } from "react-router-dom";
import type { Role } from "./api/tokenUtils";
import MainLayout from "./layouts/MainLayout";
import AccountPage from "./Pages/AccountPage";
import CatalogPage from "./Pages/CatalogPage";
import LoginPage from "./Pages/LoginPage";
import NotFoundPage from "./Pages/NotFoundPage";
import RequestsPage from "./Pages/RequestsPage";
import UsersPage from "./Pages/UsersPage";
import { SessionProvider } from "./session";
import { useSession } from "./useSession";

function WorkspaceHome() {
  const { session } = useSession();
  return <Navigate to={session?.role === "Admin" ? "/catalog" : "/requests"} replace />;
}

function RequireRole({ roles }: { roles: Role[] }) {
  const { session } = useSession();
  return session && roles.includes(session.role) ? <Outlet /> : <NotFoundPage forbidden />;
}

const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <WorkspaceHome /> },
      { path: "catalog", element: <CatalogPage /> },
      { path: "account", element: <AccountPage /> },
      {
        element: <RequireRole roles={["Manager", "Employee"]} />,
        children: [{ path: "requests", element: <RequestsPage /> }],
      },
      {
        element: <RequireRole roles={["Admin", "Manager"]} />,
        children: [{ path: "users", element: <UsersPage /> }],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  return <SessionProvider><RouterProvider router={router} /></SessionProvider>;
}
