import * as React from "react";
import { Search, Bell, HelpCircle, Command, AlertTriangle, CheckCircle2, Rocket, Database, Plug, Sparkles, Mail } from "lucide-react";
import { IconButton } from "./ui/IconButton";
import { useAppStore } from "../store";
import { useLocation, useNavigate } from "react-router-dom";

// Pages where the ticket search bar and the bell/help icons don't belong:
// Channels is a settings page and Super Admin is a platform-wide view, so
// searching this account's tickets makes no sense on either.
const HIDE_TOPBAR_ON = ["/channels", "/admin"];

export const Topbar = () => {
  const { tickets } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = React.useState("");
  const [focused, setFocused] = React.useState(false);
  const [openMenu, setOpenMenu] = React.useState<"notifications" | "help" | null>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // After all hooks, so React's hook order stays the same on every render.
  if (HIDE_TOPBAR_ON.includes(location.pathname)) return null;

  const escalated = tickets.filter((t) => t.status === "escalated");

  // Simple search — filter tickets by subject/customer
  const results = query.trim().length > 1
    ? tickets.filter(t =>
        t.subject?.toLowerCase().includes(query.toLowerCase()) ||
        t.customerName?.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 5)
    : [];

  return (
    <header className="h-[52px] w-full bg-bg-elevated border-b border-border-faint flex items-center justify-between px-5 z-30 gap-4">
      {/* Search */}
      <div className="relative flex-1 max-w-[280px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={13} />
        <input
          type="text"
          placeholder="Search tickets..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          className="w-full bg-surface border border-border-faint rounded-xl h-8 pl-8 pr-10 text-[12px] text-text-primary placeholder:text-text-disabled outline-none focus:border-brand/40 focus:bg-bg transition-all"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5 pointer-events-none">
          <Command size={9} className="text-text-disabled" />
          <span className="text-[9px] font-bold text-text-disabled">K</span>
        </div>

        {/* Search dropdown */}
        {focused && results.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-bg-elevated border border-border-faint rounded-xl shadow-xl overflow-hidden z-50">
            {results.map(t => (
              <button
                key={t.id}
                onClick={() => { navigate(`/inbox?ticket=${t.id}`); setQuery(""); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-surface text-left transition-colors"
              >
                <div className="w-6 h-6 rounded-md bg-brand/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-[9px] font-black text-brand">{(t.initials || "?").substring(0,2)}</span>
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-text-primary truncate">{t.customerName}</div>
                  <div className="text-[10px] text-text-muted truncate">{t.subject}</div>
                </div>
                {t.status === "escalated" && (
                  <span className="text-[9px] font-black text-danger bg-danger/10 px-1.5 py-0.5 rounded-full flex-shrink-0">ESC</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right */}
      <div className="relative flex items-center gap-3" ref={menuRef}>
        <div className="flex items-center gap-0.5 border-l border-border-faint pl-3">
          <div className="relative">
            <IconButton
              aria-label="Notifications"
              onClick={() => setOpenMenu((m) => (m === "notifications" ? null : "notifications"))}
            >
              <Bell size={15} />
            </IconButton>
            {escalated.length > 0 && (
              <span className="pointer-events-none absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-danger text-white text-[9px] font-bold flex items-center justify-center">
                {escalated.length > 9 ? "9+" : escalated.length}
              </span>
            )}
          </div>
          <IconButton
            aria-label="Help"
            onClick={() => setOpenMenu((m) => (m === "help" ? null : "help"))}
          >
            <HelpCircle size={15} />
          </IconButton>
        </div>

        {/* Notifications dropdown */}
        {openMenu === "notifications" && (
          <div className="absolute right-0 top-full mt-2 w-[300px] bg-surface border border-border-faint rounded-2xl shadow-xl overflow-hidden z-50">
            <div className="px-4 py-3 border-b border-border-faint flex items-center justify-between">
              <span className="text-[12px] font-bold text-text-primary">Notifications</span>
              {escalated.length > 0 && (
                <span className="text-[10px] font-semibold text-danger">{escalated.length} escalated</span>
              )}
            </div>
            <div className="max-h-[280px] overflow-y-auto divide-y divide-border-faint">
              {escalated.length === 0 ? (
                <div className="px-4 py-8 flex flex-col items-center text-center gap-1.5">
                  <CheckCircle2 size={20} className="text-success" />
                  <p className="text-[12px] font-semibold text-text-primary">You're all caught up</p>
                  <p className="text-[11px] text-text-muted">No escalated conversations right now.</p>
                </div>
              ) : (
                escalated.slice(0, 6).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      navigate(`/inbox?ticket=${t.id}`);
                    }}
                    className="w-full px-4 py-3 flex items-start gap-2.5 text-left hover:bg-mist transition-colors"
                  >
                    <AlertTriangle size={14} className="text-danger mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-text-primary truncate">{t.customerName}</div>
                      <div className="text-[11px] text-text-muted truncate">{t.content || t.subject || "Needs human reply"}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
            {escalated.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  navigate("/escalations");
                }}
                className="w-full py-2.5 text-[12px] font-semibold text-brand border-t border-border-faint hover:bg-brand-faint transition-colors"
              >
                View all escalations
              </button>
            )}
          </div>
        )}

        {/* Help dropdown */}
        {openMenu === "help" && (
          <div className="absolute right-0 top-full mt-2 w-[240px] bg-surface border border-border-faint rounded-2xl shadow-xl overflow-hidden z-50 py-1.5">
            <div className="px-4 py-2 border-b border-border-faint text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Help & Shortcuts
            </div>
            {[
              { label: "Quick Setup", path: "/onboarding", icon: Rocket },
              { label: "Knowledge Base", path: "/knowledge-base", icon: Database },
              { label: "Connect Channels", path: "/channels", icon: Plug },
              { label: "Lead Automation", path: "/lead-automation", icon: Sparkles },
              { label: "Contact Support", path: "/contact", icon: Mail },
            ].map(({ label, path, icon: Icon }) => (
              <button
                key={path}
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  navigate(path);
                }}
                className="w-full px-4 py-2.5 flex items-center gap-2.5 text-[12px] font-medium text-text-primary hover:bg-mist transition-colors text-left"
              >
                <Icon size={14} className="text-text-muted" />
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
};
