import { cn } from "@/src/lib/utils";
import {
  LayoutDashboard, Inbox, Sparkles, AlertTriangle, FileText,
  Database, Rocket, Plug, ChartBar, LogOut, ChevronRight, CreditCard, ShieldCheck, Cpu
} from "lucide-react";
import { Badge } from "./ui/Badge";
import { Logo } from "./Logo";
import { useNavigate, useLocation } from "react-router-dom";
import * as React from "react";
import { useAppStore } from "../store";
import { motion, AnimatePresence } from "motion/react";

export type SectionType = "Operations" | "Admin" | "Analytics" | "Platform";

const navItems = {
  Operations: [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
    { id: "report", label: "Report", icon: FileText, path: "/report" },
    { id: "inbox", label: "Inbox", icon: Inbox, path: "/inbox" },
    { id: "escalations", label: "Escalations", icon: AlertTriangle, path: "/escalations" },
  ],
  Admin: [
    { id: "onboarding", label: "Quick Setup", icon: Rocket, path: "/onboarding" },
    { id: "kb", label: "Knowledge Base", icon: Database, path: "/knowledge-base" },
    { id: "channels", label: "Channels", icon: Plug, path: "/channels" },
    { id: "ai-models", label: "AI Models", icon: Cpu, path: "/ai-models" },
    { id: "lead-automation", label: "Lead Automation", icon: Sparkles, path: "/lead-automation" },
    { id: "billing", label: "Billing", icon: CreditCard, path: "/billing" },
  ],
  Analytics: [
    { id: "insights", label: "Analytics", icon: ChartBar, path: "/analytics" },
  ],
  // Only shown to super admins (user.isSuperAdmin from /api/user/me, which
  // the server derives from the SUPER_ADMIN_EMAILS env var). Hiding it is
  // just tidiness — the server refuses every /api/admin call from anyone else.
  Platform: [
    { id: "admin", label: "Super Admin", icon: ShieldCheck, path: "/admin" },
  ],
};

export const Sidebar = ({ mobileOpen = false, onClose }: { mobileOpen?: boolean; onClose?: () => void }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isInboxRoute = location.pathname === "/inbox";
  const { user, setToken, tickets, aiDrafts, markSectionSeen } = useAppStore();

  const sections = (Object.keys(navItems) as SectionType[]).filter(
    section => section !== "Platform" || !!user?.isSuperAdmin
  );

  const escalatedCount = tickets.filter(
    t => t.status === "escalated" || (aiDrafts && aiDrafts[t.id]?.status === "escalated")
  ).length;

  const getBadge = (id: string) => {
    if (id === "inbox") {
      const lastSeen = user?.lastSeenInboxAt ? new Date(user.lastSeenInboxAt) : null;
      const newCount = lastSeen
        ? tickets.filter(t => t.status !== "escalated" && new Date(t.createdAt) > lastSeen).length
        : tickets.filter(t => t.status !== "escalated").length;
      return newCount > 0 ? String(newCount) : null;
    }
    if (id === "escalations") {
      const lastSeen = user?.lastSeenEscalAt ? new Date(user.lastSeenEscalAt) : null;
      const newCount = lastSeen ? 0 : escalatedCount;
      return newCount > 0 ? String(newCount) : null;
    }
    return null;
  };

  const handleNavClick = (path: string, id: string) => {
    if (id === "inbox" || id === "escalations") markSectionSeen(id as any);
    navigate(path);
    onClose?.();
  };

  const handleLogout = () => { setToken(null); navigate("/"); onClose?.(); };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-navy/40 z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          "w-[240px] h-[100dvh] bg-surface border-r border-border-faint flex flex-col z-50 select-none transition-transform duration-200",
          isInboxRoute && "lg:w-[200px]",
          "fixed inset-y-0 left-0 lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
      {/* Logo */}
      <div className="px-6 py-5 border-b border-border-faint">
        <button onClick={() => navigate("/")} className="flex items-center gap-3 group w-full text-left">
          <Logo variant="full" size="md" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-8">
        {sections.map((section) => (
          <div key={section}>
            <div className="px-2 mb-3 text-[11px] font-bold text-text-disabled uppercase tracking-[0.15em]">
              {section}
            </div>
            <div className="space-y-1">
              {navItems[section as keyof typeof navItems].map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                const badge = getBadge(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.path, item.id)}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-150 group relative text-left",
                      isActive
                        ? "bg-brand/10 text-brand"
                        : "text-text-muted hover:bg-surface-high hover:text-text-primary"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={18} className={cn("flex-shrink-0", isActive ? "text-brand" : "text-text-muted group-hover:text-text-primary")} />
                      <span className={cn("text-[13px] font-bold", isActive ? "text-brand" : "font-semibold")}>{item.label}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {badge && (
                        <span className={cn(
                          "text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center",
                          isActive ? "bg-brand/20 text-brand" : "bg-brand/15 text-brand"
                        )}>{badge}</span>
                      )}
                      {isActive && <ChevronRight size={12} className="text-brand/70" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="px-3 py-4 border-t border-border-faint">
        <div className="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-surface-high transition-colors group cursor-pointer" onClick={handleLogout} title="Sign out">
          <div className="w-7 h-7 rounded-lg bg-brand/15 flex items-center justify-center flex-shrink-0">
            <span className="text-[11px] font-black text-brand">
              {user?.email ? user.email.substring(0, 2).toUpperCase() : "AG"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[12px] font-semibold text-text-primary truncate leading-none">
              {user?.email ? user.email.split("@")[0] : "Agent"}
            </div>
            <div className="text-[10px] text-text-muted truncate mt-0.5">{user?.email || "Support Agent"}</div>
          </div>
          <LogOut size={13} className="text-text-disabled group-hover:text-danger flex-shrink-0 transition-colors" />
        </div>
      </div>
    </aside>
    </>
  );
};
