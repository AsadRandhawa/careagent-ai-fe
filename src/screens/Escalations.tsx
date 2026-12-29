import * as React from "react";
import { motion } from "motion/react";
import { SectionHeader } from "../components/SectionHeader";
import { Card } from "../components/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Avatar } from "../components/ui/Avatar";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  MessageCircleWarning,
  RefreshCw,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import { useAppStore } from "../store";
import { useNavigate } from "react-router-dom";

const CHANNEL_LABELS: Record<string, string> = {
  gmail: "Gmail",
  facebook: "Facebook",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  website: "Website Live Chat",
};

export const Escalations = () => {
  const navigate = useNavigate();
  const { tickets, aiDrafts, isFetchingTickets, setTickets, setAiDrafts, token, fetchTickets } =
    useAppStore();
  const [search, setSearch] = React.useState("");
  const [channelFilter, setChannelFilter] = React.useState<string>("all");

  React.useEffect(() => {
    if (token) fetchTickets();
  }, [token, fetchTickets]);

  const escalatedTickets = React.useMemo(
    () =>
      tickets.filter(
        (ticket) =>
          ticket.status === "escalated" ||
          (aiDrafts && aiDrafts[ticket.id]?.status === "escalated")
      ),
    [tickets, aiDrafts]
  );

  const filteredTickets = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return escalatedTickets.filter((ticket) => {
      if (channelFilter !== "all" && ticket.channel !== channelFilter) return false;
      if (!q) return true;
      const reason = aiDrafts[ticket.id]?.reason || "";
      return (
        (ticket.customerName || "").toLowerCase().includes(q) ||
        (ticket.content || "").toLowerCase().includes(q) ||
        reason.toLowerCase().includes(q)
      );
    });
  }, [escalatedTickets, aiDrafts, search, channelFilter]);

  const channels = React.useMemo(() => {
    const set = new Set<string>();
    escalatedTickets.forEach((t) => {
      if (t.channel) set.add(t.channel);
    });
    return Array.from(set);
  }, [escalatedTickets]);

  const handleDismiss = async (ticketId: string) => {
    setTickets((prev: any[]) =>
      prev.map((t) => (t.id === ticketId ? { ...t, status: "new" } : t))
    );
    setAiDrafts((prev: any) => {
      const d = { ...prev };
      if (d[ticketId]) d[ticketId] = { ...d[ticketId], status: "draft" };
      return d;
    });
    try {
      const apiUrl = (
        import.meta.env.VITE_API_URL || "https://careagent-ai-be-production.up.railway.app"
      ).replace(/\/+$/, "");
      await fetch(`${apiUrl}/api/tickets/dismiss`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ticketId }),
      });
    } catch (e) {
      console.error("Dismiss failed:", e);
    }
  };

  const handleTakeOver = async (ticketId: string) => {
    setTickets((prev: any[]) =>
      prev.map((t) => (t.id === ticketId ? { ...t, status: "new" } : t))
    );
    try {
      const apiUrl = (
        import.meta.env.VITE_API_URL || "https://careagent-ai-be-production.up.railway.app"
      ).replace(/\/+$/, "");
      await fetch(`${apiUrl}/api/tickets/dismiss`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ticketId, status: "in_progress" }),
      });
    } catch (e) {
      console.error("Take over failed:", e);
    }
    navigate(`/inbox?ticket=${ticketId}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-8 max-w-[1100px] mx-auto"
    >
      <SectionHeader
        title="Escalations"
        subtitle="Conversations waiting for a human reply."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={escalatedTickets.length > 0 ? "danger" : "success"} size="sm">
              {escalatedTickets.length} active
            </Badge>
            <Button
              size="sm"
              variant="ghost"
              icon={<RefreshCw size={14} className={isFetchingTickets ? "animate-spin" : ""} />}
              onClick={() => fetchTickets()}
              disabled={isFetchingTickets}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {escalatedTickets.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-border-mid bg-surface p-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => setChannelFilter("all")}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold transition-all ${
                channelFilter === "all"
                  ? "bg-brand text-white shadow-sm"
                  : "text-text-second hover:text-text-primary hover:bg-mist"
              }`}
            >
              All ({escalatedTickets.length})
            </button>
            {channels.map((ch) => {
              const count = escalatedTickets.filter((t) => t.channel === ch).length;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannelFilter(ch)}
                  className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold transition-all ${
                    channelFilter === ch
                      ? "bg-brand text-white shadow-sm"
                      : "text-text-second hover:text-text-primary hover:bg-mist"
                  }`}
                >
                  {CHANNEL_LABELS[ch] || ch} ({count})
                </button>
              );
            })}
          </div>

          <label className="relative flex-1 min-w-[220px] max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search escalations..."
              className="w-full rounded-xl border border-border-mid bg-surface py-2 pl-9 pr-3 text-[12px] focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all"
            />
          </label>
        </div>
      )}

      <div className="space-y-4">
        {isFetchingTickets && escalatedTickets.length === 0 ? (
          <Card>
            <div className="py-12 text-center text-[13px] text-text-muted">
              Loading escalations...
            </div>
          </Card>
        ) : filteredTickets.length === 0 ? (
          <Card>
            <div className="py-14 flex flex-col items-center text-center gap-2">
              <CheckCircle2 size={28} className="text-success" />
              <p className="text-[14px] font-semibold text-text-primary">
                {escalatedTickets.length === 0
                  ? "No active escalations"
                  : "No matching escalations"}
              </p>
              <p className="text-[12px] text-text-muted">
                {escalatedTickets.length === 0
                  ? "All conversations are currently handled."
                  : "Try clearing your search or channel filter."}
              </p>
            </div>
          </Card>
        ) : (
          filteredTickets.map((ticket) => {
            const draftInfo = aiDrafts[ticket.id];
            const reason =
              draftInfo?.reason ||
              (ticket as any).escalationReason ||
              "Flagged for human review";

            return (
              <Card
                key={ticket.id}
                className="transition-all hover:shadow-md hover:border-border-mid"
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <Avatar initials={ticket.initials} size={40} variant="danger" isEscalated />

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="text-[15px] font-bold text-text-primary truncate">
                          {ticket.customerName}
                        </h3>
                        <Badge variant="default" size="xs">
                          {CHANNEL_LABELS[ticket.channel] || ticket.channel || "Unknown"}
                        </Badge>
                      </div>
                      <Badge variant="danger" size="xs">
                        <AlertTriangle size={11} className="mr-1" /> Escalated
                      </Badge>
                    </div>

                    {ticket.content && (
                      <p className="text-[13px] text-text-primary/90 mb-3 line-clamp-2">
                        {ticket.content}
                      </p>
                    )}

                    <div className="flex items-start gap-2 rounded-xl bg-danger-faint/60 border border-danger/10 px-3 py-2 mb-4">
                      <MessageCircleWarning size={14} className="text-danger mt-0.5 shrink-0" />
                      <p className="text-[12px] text-text-second leading-relaxed">{reason}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleTakeOver(ticket.id)}
                      >
                        <UserCheck size={13} className="mr-1" /> Take over
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/inbox?ticket=${ticket.id}`)}
                      >
                        <Eye size={13} className="mr-1" /> Open in inbox
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDismiss(ticket.id)}
                      >
                        <X size={13} className="mr-1" /> Dismiss
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </motion.div>
  );
};
