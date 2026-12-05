import { useState } from "react";
import { Navigate, NavLink, Outlet, useMatch } from "react-router-dom";
import { FiBox, FiChevronRight, FiClipboard, FiLogOut, FiMenu, FiUser, FiUsers, FiX } from "react-icons/fi";
import { Brand } from "../components/Workspace";
import { useSession } from "../useSession";
import type { Role } from "../api/tokenUtils";

const navigation = [
  { to: "/requests", label: "Product requests", employeeLabel: "My requests", icon: FiClipboard, roles: ["Employee", "Manager"] },
  { to: "/catalog", label: "Product catalog", icon: FiBox, roles: ["Employee", "Manager", "Admin"] },
  { to: "/users", label: "User accounts", icon: FiUsers, roles: ["Manager", "Admin"] },
  { to: "/account", label: "My account", icon: FiUser, roles: ["Employee", "Manager", "Admin"] },
];

function WorkspaceLayout({ role }: { role: Role }) {
  const { session, signOut } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const match = useMatch("/:section");
  const links = navigation.filter((link) => link.roles.includes(role));
  const active = links.find((link) => link.to === "/" + match?.params.section);
  const heading = (role === "Employee" ? active?.employeeLabel : undefined) || active?.label;
  const MenuIcon = menuOpen ? FiX : FiMenu;

  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className={"sidebar" + (menuOpen ? " sidebar-open" : "")} id="workspace-navigation">
        <Brand />
        <p className="nav-heading">Workspace</p>
        <nav className="sidebar-nav" aria-label="Workspace navigation">
          {links.map(({ to, label, icon: Icon, employeeLabel }) => (
            <NavLink key={to} to={to} className="nav-link" onClick={() => setMenuOpen(false)}>
              <Icon aria-hidden="true" />{role === "Employee" && employeeLabel ? employeeLabel : label}
            </NavLink>
          ))}
        </nav>
        <button className="nav-link sign-out" onClick={() => signOut()}>
          <FiLogOut aria-hidden="true" /> Sign out
        </button>
      </aside>

      <div className="workspace-body">
        <header className="topbar">
          <div className="breadcrumb">
            <button type="button" className="icon-button mobile-menu" aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen} aria-controls="workspace-navigation" onClick={() => setMenuOpen(!menuOpen)}>
              <MenuIcon aria-hidden="true" />
            </button>
            <span className="breadcrumb-root">Workspace</span>
            {heading && <><FiChevronRight className="breadcrumb-chevron" aria-hidden="true" /><strong>{heading}</strong></>}
          </div>
          <NavLink className="profile-link" to="/account" aria-label="My account" onClick={() => setMenuOpen(false)}>
            <span className="avatar" aria-hidden="true">{session?.initials}</span>
            <span className="profile-text"><strong>{session?.name}</strong><small>{role === "Admin" ? "Administrator" : role}</small></span>
          </NavLink>
        </header>
        <main className="main-content" id="main-content" tabIndex={-1}><Outlet /></main>
      </div>
    </div>
  );
}

export default function MainLayout() {
  const { session } = useSession();
  return session ? <WorkspaceLayout role={session.role} /> : <Navigate to="/login" replace />;
}
