import { BookOpenText, BrainCircuit, ChartColumnBig, Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import SettingsModal from "./SettingsModal";

const navItems = [
  { to: "/papers", label: "Papers", icon: BookOpenText },
  { to: "/dashboard", label: "Dashboard", icon: ChartColumnBig },
  { to: "/ask", label: "Ask AI", icon: BrainCircuit },
];

function NavItem({ to, label, icon: Icon, mobile = false, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        [
          "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition",
          isActive ? "bg-white text-text-primary shadow-soft" : "text-text-secondary hover:bg-white/70 hover:text-text-primary",
          mobile ? "w-full justify-start" : "",
        ].join(" ")
      }
    >
      <Icon className="h-4 w-4" />
      {label}
    </NavLink>
  );
}

export default function AppLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-base/90 backdrop-blur">
        <div className="container-shell flex h-20 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white shadow-card">
              <BookOpenText className="h-6 w-6" />
            </div>
            <div>
              <div className="font-display text-2xl font-semibold tracking-tight">BrightLearn</div>
              <div className="text-xs text-text-secondary">Board prep with real exam pressure</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 rounded-full border border-white/70 bg-white/50 p-2 md:flex">
            {navItems.map((item) => <NavItem key={item.to} {...item} />)}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button className="btn-ghost" onClick={() => setSettingsOpen(true)}>Settings</button>
            <Link to="/papers" className="btn-primary">Start Practising</Link>
          </div>

          <button
            className="inline-flex rounded-xl border bg-white p-3 md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t bg-base md:hidden">
            <div className="container-shell flex flex-col gap-2 py-4">
              {navItems.map((item) => (
                <NavItem key={item.to} {...item} mobile onClick={() => setMenuOpen(false)} />
              ))}
              <button
                className="btn-secondary justify-start"
                onClick={() => {
                  setSettingsOpen(true);
                  setMenuOpen(false);
                }}
              >
                Settings
              </button>
            </div>
          </div>
        )}
      </header>

      <main>{children}</main>
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
