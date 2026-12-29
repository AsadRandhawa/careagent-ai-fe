import * as React from "react";
import { motion } from "motion/react";
import { SectionHeader } from "../components/SectionHeader";
import { MetricCard } from "../components/MetricCard";
import { Card } from "../components/Card";
import { StatRow } from "../components/StatRow";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { ProgressBar } from "../components/ui/ProgressBar";
import { Modal } from "../components/ui/Modal";
import { MiniBarChart } from "../components/MiniBarChart";
import { TicketRow } from "../components/TicketRow";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  TrendingUp, AlertCircle, Plus, Sparkles, Filter, Calendar, MessageCircle,
  Globe, Clock, Mail, RefreshCw, MessageSquare, Instagram,
} from "lucide-react";
import { useAppStore } from "../store";
import { useNavigate } from "react-router-dom";

const CATEGORY_COLORS = ["bg-brand", "bg-danger", "bg-purple", "bg-teal", "bg-warn"];

const formatTimeWaiting = (dateStr?: string | Date) => {
  if (!dateStr) return "—";
  const ms = Date.now() - new Date(dateStr).getTime();
  if (Number.isNaN(ms) || ms < 0) return "just now";
  const mins = Math.floor(ms / (1000 * 60));
  if (mins < 60) return `${mins}m waiting`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h waiting`;
  return `${Math.floor(hrs / 24)}d waiting`;
};

// ── Channel config ────────────────────────────────────────────────────────────
const CHANNEL_CFG = [
  {
    id: "WhatsApp",
    color: "#25D366",
    bgClass: "bg-[#25D366]/10",
    borderClass: "border-[#25D366]/20",
    textClass: "text-[#25D366]",
    icon: <MessageCircle size={14} />,
  },
  {
    id: "Facebook",
    color: "#1877F2",
    bgClass: "bg-[#1877F2]/10",
    borderClass: "border-[#1877F2]/20",
    textClass: "text-[#1877F2]",
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
      </svg>
    ),
  },
  {
    id: "Instagram",
    color: "#E1306C",
    bgClass: "bg-[#E1306C]/10",
    borderClass: "border-[#E1306C]/20",
    textClass: "text-[#E1306C]",
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zM12 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/>
      </svg>
    ),
  },
  {
    id: "Website",
    color: "#14B8A6",
    bgClass: "bg-teal/10",
    borderClass: "border-teal/20",
    textClass: "text-teal",
    icon: <Globe size={14} />,
  },
  {
    id: "Gmail",
    color: "#EA4335",
    bgClass: "bg-[#EA4335]/10",
    borderClass: "border-[#EA4335]/20",
    textClass: "text-[#EA4335]",
    icon: <Mail size={14} />,
  },
];

export const Analytics = () => {
  const navigate = useNavigate();
  const {
    token,
    ticketStats,    isFetchingStats,    fetchTicketStats,
    aiInsights,     isFetchingInsights, fetchAIInsights,
    syncTickets, tickets, isFetchingTickets, fetchTickets,
  } = useAppStore();

  const [days, setDays] = React.useState(30);
  const [activeMetricModal, setActiveMetricModal] = React.useState<"open" | "resolution" | "escalation" | null>(null);
  const [metricDetails, setMetricDetails] = React.useState<any>(null);
  const [isLoadingDetails, setIsLoadingDetails] = React.useState(false);

  React.useEffect(() => {
    if (!token) return;
    const init = async () => {
      await syncTickets();
      await Promise.all([fetchTicketStats(days), fetchAIInsights(), fetchTickets()]);
    };
    init();
  }, [token, days]); // eslint-disable-line react-hooks/exhaustive-deps

  const openMetricModal = async (metric: "open" | "resolution" | "escalation") => {
    setActiveMetricModal(metric);
    setIsLoadingDetails(true);
    setMetricDetails(null);
    try {
      const apiUrl = (import.meta.env.VITE_API_URL || "https://careagent-ai-be-production.up.railway.app").replace(/\/+$/, "");
      const res = await fetch(`${apiUrl}/api/tickets/stats/details?metric=${metric}&days=${days}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setMetricDetails(await res.json());
    } catch (err) {
      console.error("[Analytics] Failed to fetch metric details:", err);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const stats    = ticketStats;
  const insights = aiInsights;
  const channelReplyRates = stats?.channelReplyRates ?? [];

  const miniBarData = React.useMemo(() => {
    const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const today = new Date();
    const counts: Record<string, number> = {};
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      counts[labels[date.getDay()]] = 0;
    }
    tickets.forEach((ticket) => {
      if (!ticket.createdAt) return;
      const date = new Date(ticket.createdAt);
      const daysSince = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
      if (daysSince <= 6) counts[labels[date.getDay()]] = (counts[labels[date.getDay()]] || 0) + 1;
    });
    return Object.entries(counts).map(([label, value]) => ({
      label,
      value,
      highlight: label === labels[today.getDay()],
    }));
  }, [tickets]);

  // Combine per-day data for the grouped bar chart. Previously this was a
  // module-level constant computed once from mockStats at import time;
  // now it depends on fetched data, so it has to live inside the
  // component and recompute whenever real stats change.
  const replyRateData = React.useMemo(() => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return days.map(day => {
      const entry: Record<string, any> = { day };
      channelReplyRates.forEach(ch => {
        const found = (ch.data as any[]).find(d => d.day === day);
        entry[ch.channel] = found?.secs ?? 0;
      });
      return entry;
    });
  }, [channelReplyRates]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-8 max-w-[1400px] mx-auto"
    >
      <SectionHeader
        title="Predictive insights"
        subtitle="Performance metrics and AI-driven growth opportunities."
        actions={
          <>
            <Button size="sm" variant={days === 30 ? "primary" : "ghost"} icon={<Calendar size={14} />} onClick={() => setDays(30)}>
              Last 30 Days
            </Button>
            <Button size="sm" variant={days === 7 ? "primary" : "ghost"} icon={<Filter size={14} />} onClick={() => setDays(7)}>
              Last 7 Days
            </Button>
          </>
        }
      />

      {/* ── Top Metric Cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <MetricCard
          label="Open Tickets"
          value={String(stats?.openTickets ?? 0)}
          subtext={`${stats?.openTickets ?? 0} new, ${stats?.escalated ?? 0} escalated`}
          icon={<TrendingUp size={16} />}
          onClick={() => openMetricModal("open")}
        />
        <MetricCard
          label="Resolved"
          value={String(stats?.resolvedThisPeriod ?? 0)}
          subtext={`Last ${days} days`}
          icon={<Sparkles size={16} className="text-brand" />}
        />
        <MetricCard
          label="Avg Resolution"
          value={stats?.avgResolutionTime ?? "N/A"}
          subtext="Per ticket"
          icon={<TrendingUp size={16} className="text-success" />}
          onClick={() => openMetricModal("resolution")}
        />
        <MetricCard
          label="Escalation Rate"
          value={stats?.escalationRate ?? "0.0%"}
          subtext="Last 30 days"
          icon={<AlertCircle size={16} className="text-purple" />}
          onClick={() => openMetricModal("escalation")}
        />
      </div>

      {/* ── Channel Reply Rate Cards ───────────────────────────────────────── */}
      {channelReplyRates.length > 0 ? (
        <div className="grid grid-cols-4 gap-6 mb-8">
          {channelReplyRates.map(ch => {
            // Was a non-null assertion (`.find(...)!`) — crashed the
            // entire Analytics page if the backend ever sent a channel
            // with no matching entry here, which is exactly what happened
            // live: the backend already maps 'instagram' -> 'Instagram'
            // (computeChannelReplyRates/REPLY_RATE_CHANNEL_DISPLAY), but
            // this list never had an Instagram entry until now. Falling
            // back to a generic style instead of a fixed list of 4
            // assertion means any future channel added on the backend
            // degrades gracefully here instead of blanking the page.
            const cfg = CHANNEL_CFG.find(c => c.id === ch.channel) || {
              id: ch.channel, color: '#8B8B8B', bgClass: 'bg-white/5',
              borderClass: 'border-white/10', textClass: 'text-text-muted',
              icon: <MessageCircle size={14} />,
            };
            const escPct = ch.totalTickets > 0 ? Math.round((ch.escalated / ch.totalTickets) * 100) : 0;
            const rawMax = Math.max(...ch.data.map((d: any) => d.secs));
            // A channel can have real tickets but zero measured replies yet
            // (e.g. everything's still unanswered) — rawMax would be 0 in
            // that case, and dividing by it produces NaN bar heights rather
            // than empty bars.
            const maxSecs = rawMax > 0 ? rawMax : 1;
            return (
            <div
              key={ch.channel}
              className={`rounded-2xl border p-5 ${cfg.bgClass} ${cfg.borderClass} flex flex-col gap-3`}
            >
              <div className="flex items-center justify-between">
                <div className={`flex items-center gap-2 text-[13px] font-bold ${cfg.textClass}`}>
                  {cfg.icon}
                  {ch.channel}
                </div>
                <Badge variant="default" size="xs" className="font-mono bg-surface/60 border-border-mid">
                  {ch.totalTickets} tickets
                </Badge>
              </div>

              <div className="flex items-end gap-3">
                <div>
                  <p className="text-[28px] font-black text-text-primary leading-none">{ch.avgSecs}s</p>
                  <p className="text-[11px] text-text-muted mt-1 flex items-center gap-1">
                    <Clock size={10} /> avg first reply
                  </p>
                </div>
                <div className="flex-1 pb-1">
                  <div className="flex items-end gap-0.5 h-8">
                    {ch.data.map((d: any, i: number) => (
                      <div
                        key={i}
                        className="flex-1 rounded-sm opacity-70"
                        style={{
                          height: `${Math.max(Math.round((d.secs / maxSecs) * 100), 10)}%`,
                          backgroundColor: cfg.color,
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-[9px] text-text-muted font-mono mt-1 text-right">7-day trend</p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-white/5">
                <div className="flex-1">
                  <div className="flex justify-between text-[10px] text-text-muted mb-1">
                    <span>Escalation rate</span>
                    <span className="font-mono">{escPct}%</span>
                  </div>
                  <div className="h-1 bg-surface-high rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-danger/80 transition-all"
                      style={{ width: `${escPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      ) : (
        <Card className="mb-8">
          <div className="text-center text-text-muted text-sm py-4">
            No channel activity yet. Reply-rate data will appear here once messages start coming in.
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ── Left Column ─────────────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-8">

          {/* Reply Rate by Channel — grouped bar chart */}
          <Card className="h-[360px] flex flex-col">
            <h3 className="text-[12px] font-bold text-text-muted uppercase tracking-widest mb-6">
              Reply Rate by Channel (avg seconds to first reply)
            </h3>
            <div className="flex-1 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={replyRateData} barSize={10} barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1A2233" />
                  <XAxis dataKey="day" stroke="#4A5568" fontSize={10} axisLine={false} tickLine={false} dy={8} />
                  <YAxis stroke="#4A5568" fontSize={10} axisLine={false} tickLine={false} tickFormatter={v => `${v}s`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0D1219", border: "1px solid #1E2A3D", borderRadius: "8px", fontSize: "12px" }}
                    itemStyle={{ color: "#F0F4F8" }}
                    formatter={(v: any) => [`${v}s`, ""]}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: "11px", paddingTop: "12px" }}
                    iconType="circle"
                    iconSize={8}
                  />
                  {channelReplyRates.map(ch => (
                    <Bar key={ch.channel} dataKey={ch.channel} fill={ch.color} radius={[3, 3, 0, 0]} opacity={0.85} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Volume Trend */}
          <Card className="h-[300px] flex flex-col">
            <h3 className="text-[12px] font-bold text-text-muted uppercase tracking-widest mb-6">
              Ticket Volume Trend
            </h3>
            <div className="flex-1 w-full">
              {isFetchingStats ? (
                <div className="flex items-center justify-center h-full text-text-muted text-sm">Loading chart data...</div>
              ) : stats?.volumeTrend?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.volumeTrend}>
                    <defs>
                      <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#3B82F6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}   />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1A2233" />
                    <XAxis dataKey="name" stroke="#4A5568" fontSize={10} axisLine={false} tickLine={false} dy={10} />
                    <YAxis stroke="#4A5568" fontSize={10} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0D1219", border: "1px solid #1E2A3D", borderRadius: "8px", fontSize: "12px" }}
                      itemStyle={{ color: "#F0F4F8" }}
                    />
                    <Area type="monotone" dataKey="count" stroke="#3B82F6" fillOpacity={1} fill="url(#colorCount)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-text-muted text-sm">
                  No volume data yet. Sync tickets to see trends.
                </div>
              )}
            </div>
          </Card>

          {/* Recent tickets — moved unchanged from Dashboard */}
          <Card variant="noPad">
            <div className="p-5 border-b border-border-faint flex items-center justify-between">
              <h3 className="text-[13px] font-bold uppercase tracking-widest text-text-muted">Recent Tickets</h3>
              <Button size="xs" variant="ghost" onClick={() => navigate("/inbox")}>View all</Button>
            </div>
            <div className="divide-y divide-border-faint">
              {isFetchingTickets && tickets.length === 0 ? (
                <div className="p-5 text-center text-text-muted text-sm">Loading tickets...</div>
              ) : tickets.length === 0 ? (
                <div className="p-5 text-center text-text-muted text-sm">No tickets yet.</div>
              ) : tickets.slice(0, 4).map((ticket) => (
                <TicketRow
                  key={ticket.id}
                  {...ticket}
                  avatarVariant={ticket.avatarVariant as any}
                  onClick={() => navigate(`/inbox?ticketId=${ticket.id}`)}
                  className="cursor-pointer hover:bg-bg-elevated/50 transition-colors"
                />
              ))}
            </div>
          </Card>

          {/* Recurring Issues */}
          <Card>
            <h3 className="text-[12px] font-bold text-text-muted uppercase tracking-widest mb-6">
              Recurring Issues Detection
            </h3>
            {isFetchingInsights ? (
              <div className="text-center text-text-muted text-sm py-4">AI is analyzing your tickets...</div>
            ) : insights?.recurringIssues?.length ? (
              <div className="space-y-5">
                {insights.recurringIssues.map((issue, i) => (
                  <div key={i} className="flex items-center justify-between group p-3 hover:bg-surface-high/20 rounded-xl transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-surface border border-border-strong flex items-center justify-center">
                        <AlertCircle
                          size={18}
                          className={issue.severity === "High" ? "text-danger" : issue.severity === "Medium" ? "text-warn" : "text-brand"}
                        />
                      </div>
                      <div>
                        <h4 className="text-[13px] font-semibold text-text-primary">{issue.title}</h4>
                        <p className="text-[11px] text-text-muted mt-0.5">{issue.count} tickets reported</p>
                      </div>
                    </div>
                    <Badge variant={issue.severity === "High" ? "danger" : "warn"} size="xs">{issue.severity}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-text-muted text-sm py-4">
                No recurring issues detected yet. Sync more tickets to enable detection.
              </div>
            )}
          </Card>
        </div>

        {/* ── Right Column ────────────────────────────────────────────────── */}
        <div className="space-y-8">

          {/* Channel Summary */}
          <Card>
            <h3 className="text-[12px] font-bold text-text-muted uppercase tracking-widest mb-4">
              Channel Summary
            </h3>
            <div className="space-y-4">
              {channelReplyRates.length > 0 ? channelReplyRates.map(ch => {
                const cfg = CHANNEL_CFG.find(c => c.id === ch.channel) || {
                  id: ch.channel, color: '#8B8B8B', bgClass: 'bg-white/5',
                  borderClass: 'border-white/10', textClass: 'text-text-muted',
                  icon: <MessageCircle size={14} />,
                };
                return (
                  <div key={ch.channel} className="flex items-center gap-3">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${cfg.bgClass} ${cfg.textClass}`}>
                      {cfg.icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between text-[12px] mb-1">
                        <span className="text-text-second font-medium">{ch.channel}</span>
                        <span className="font-mono text-text-muted">{ch.avgSecs}s avg</span>
                      </div>
                      <div className="h-1.5 bg-surface-high rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${Math.min((ch.avgSecs / 60) * 100, 100)}%`, backgroundColor: cfg.color, opacity: 0.8 }}
                        />
                      </div>
                    </div>
                  </div>
                );
              }) : (
                <div className="text-center text-text-muted text-sm py-4">No channel activity yet.</div>
              )}
            </div>
          </Card>

          {/* Sentiment today — moved unchanged from Dashboard */}
          <Card>
            <h3 className="text-[13px] font-bold uppercase tracking-widest text-text-muted mb-6">Sentiment Today</h3>
            {isFetchingStats ? (
              <div className="text-center text-text-muted text-sm py-4">Loading...</div>
            ) : stats?.sentimentPct ? (
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-[11px] text-success font-bold uppercase">Positive</span>
                    <span className="text-[11px] font-mono text-text-muted">{stats.sentimentPct.positive}%</span>
                  </div>
                  <ProgressBar value={stats.sentimentPct.positive} color="bg-success" />
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-[11px] text-warn font-bold uppercase">Neutral</span>
                    <span className="text-[11px] font-mono text-text-muted">{stats.sentimentPct.neutral}%</span>
                  </div>
                  <ProgressBar value={stats.sentimentPct.neutral} color="bg-warn" />
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-[11px] text-danger font-bold uppercase">Frustrated</span>
                    <span className="text-[11px] font-mono text-text-muted">{stats.sentimentPct.frustrated}%</span>
                  </div>
                  <ProgressBar value={stats.sentimentPct.frustrated} color="bg-danger" />
                </div>
              </div>
            ) : (
              <div className="text-center text-text-muted text-sm py-4">No sentiment data yet.</div>
            )}
          </Card>

          <Card>
            <h3 className="text-[13px] font-bold uppercase tracking-widest text-text-muted mb-6">Ticket volume (7d)</h3>
            <MiniBarChart data={miniBarData} />
          </Card>

          {/* AI Recommendation */}
          <Card variant="glow" className="bg-gradient-to-br from-brand-faint to-surface border-brand/20">
            <div className="flex items-center gap-3 mb-4">
              <Sparkles size={18} className="text-brand" />
              <h3 className="text-[13px] font-bold text-text-primary">AI Recommendation</h3>
            </div>
            {isFetchingInsights ? (
              <p className="text-[12px] text-text-second leading-relaxed mb-4">Analyzing your tickets...</p>
            ) : (
              <p className="text-[12px] text-text-second leading-relaxed mb-4">
                {insights?.recommendation ?? "Connect your channels and sync tickets to get personalized recommendations."}
              </p>
            )}
            <Button size="sm" variant="primary" className="w-full" icon={<Plus size={12} />} onClick={() => navigate("/knowledge-base")}>
              Update Knowledge Base
            </Button>
          </Card>

          {/* Top Categories */}
          <Card>
            <h3 className="text-[12px] font-bold text-text-muted uppercase tracking-widest mb-4">
              Top Categories
            </h3>
            {isFetchingStats ? (
              <div className="text-center text-text-muted text-sm py-4">Loading...</div>
            ) : stats?.categoryStats?.length ? (
              <div className="space-y-5">
                {stats.categoryStats.map((cat, i) => (
                  <div key={i}>
                    <div className="flex justify-between mb-1.5">
                      <span className="text-[12px] text-text-second">{cat.name}</span>
                      <span className="text-[11px] font-mono text-text-muted">{cat.value}%</span>
                    </div>
                    <ProgressBar value={cat.value} color={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-text-muted text-sm py-4">No category data yet.</div>
            )}
          </Card>

          {/* Performance Summary */}
          <Card>
            <h3 className="text-[12px] font-bold text-text-muted uppercase tracking-widest mb-4">
              Performance Summary
            </h3>
            <div className="space-y-1">
              <StatRow label="Open Tickets"      value={String(stats?.openTickets ?? 0)} />
              <StatRow label="Resolved (period)" value={String(Number.isFinite(stats?.resolvedThisPeriod) ? stats.resolvedThisPeriod : 0)} />
              <StatRow label="Escalation Rate"   value={stats?.escalationRate ?? "0%"} />
              <StatRow label="Avg Resolution"    value={stats?.avgResolutionTime ?? "N/A"} valueColor="text-success" />
            </div>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={activeMetricModal !== null}
        onClose={() => setActiveMetricModal(null)}
        title={
          activeMetricModal === "open"
            ? "Open Tickets"
            : activeMetricModal === "resolution"
            ? "Average Resolution Time"
            : "Escalation Rate Details"
        }
        description={
          activeMetricModal === "open"
            ? `${metricDetails?.count ?? stats?.openTickets ?? 0} open tickets`
            : activeMetricModal === "resolution"
            ? `Based on ${metricDetails?.count ?? stats?.resolvedThisPeriod ?? 0} resolved tickets`
            : `Last ${days} days: ${metricDetails?.ratioText || "0 of 0"} decided tickets escalated`
        }
        maxWidth="max-w-2xl"
      >
        {isLoadingDetails ? (
          <div className="text-center text-text-muted text-sm py-12 flex flex-col items-center gap-2">
            <RefreshCw size={18} className="animate-spin text-brand" />
            <span>Loading metric details...</span>
          </div>
        ) : (
          <div>
            {activeMetricModal === "open" && (
              metricDetails?.items?.length ? (
                <div className="divide-y divide-border-faint border border-border-faint rounded-xl overflow-hidden bg-surface-high/20 max-h-[420px] overflow-y-auto">
                  {metricDetails.items.map((item: any) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setActiveMetricModal(null);
                        navigate(`/inbox?ticketId=${item.id}`);
                      }}
                      className="p-3.5 flex items-center justify-between hover:bg-surface-high cursor-pointer gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center border border-border-faint">
                          {item.channel === "whatsapp" && <MessageSquare size={14} className="text-success" />}
                          {item.channel === "facebook" && <MessageSquare size={14} className="text-brand" />}
                          {item.channel === "instagram" && <Instagram size={14} className="text-danger" />}
                          {item.channel === "livechat" && <Globe size={14} className="text-teal" />}
                        </div>
                        <div className="min-w-0">
                          <span className="text-[13px] font-semibold text-text-primary truncate block">{item.customerName || "Customer"}</span>
                          <span className="text-[11px] text-text-muted capitalize">{item.channel} {item.subject ? `• ${item.subject}` : ""}</span>
                        </div>
                      </div>
                      <span className="text-[11px] text-text-muted font-mono">{formatTimeWaiting(item.receivedAt)}</span>
                    </div>
                  ))}
                </div>
              ) : <div className="text-center text-text-muted text-sm py-8">No open tickets right now.</div>
            )}

            {activeMetricModal === "resolution" && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-surface-high/30 border border-border-faint rounded-xl">
                    <div className="text-[11px] text-text-muted">Overall average</div>
                    <div className="text-xl font-bold text-text-primary mt-1">{metricDetails?.avgResolutionTime || "—"}</div>
                  </div>
                  <div className="p-3 bg-surface-high/30 border border-border-faint rounded-xl">
                    <div className="text-[11px] text-text-muted">AI resolved</div>
                    <div className="text-xl font-bold text-text-primary mt-1">{metricDetails?.resolutionBreakdown?.ai?.avgResolutionTime || "—"}</div>
                    <div className="text-[10px] text-text-muted">{metricDetails?.resolutionBreakdown?.ai?.count || 0} tickets</div>
                  </div>
                  <div className="p-3 bg-surface-high/30 border border-border-faint rounded-xl">
                    <div className="text-[11px] text-text-muted">Human resolved</div>
                    <div className="text-xl font-bold text-text-primary mt-1">{metricDetails?.resolutionBreakdown?.human?.avgResolutionTime || "—"}</div>
                    <div className="text-[10px] text-text-muted">{metricDetails?.resolutionBreakdown?.human?.count || 0} tickets</div>
                  </div>
                </div>
                <div className="p-3 bg-surface-high/50 border border-border-faint rounded-xl text-xs text-text-muted">
                  {metricDetails?.calculationExplanation || "Counted from when the message arrived to when the ticket was resolved."}
                </div>
              </div>
            )}

            {activeMetricModal === "escalation" && (
              <div className="space-y-4">
                <div className="p-3 bg-surface-high/30 border border-border-faint rounded-xl">
                  <div className="text-[11px] text-text-muted">Escalation rate</div>
                  <div className="text-xl font-bold text-text-primary mt-1">{metricDetails?.escalationRate || "—"}</div>
                  <div className="text-[11px] text-text-muted">{metricDetails?.ratioText || "0 of 0"} decided tickets</div>
                </div>
                {metricDetails?.items?.length ? (
                  <div className="divide-y divide-border-faint border border-border-faint rounded-xl overflow-hidden max-h-[420px] overflow-y-auto">
                    {metricDetails.items.map((item: any) => (
                      <div key={item.id} className="p-3">
                        <div className="text-[13px] font-semibold text-text-primary">{item.customerName || "Customer"}</div>
                        <div className="text-[11px] text-text-muted">{item.escalationReason || "Escalated for human review"}</div>
                      </div>
                    ))}
                  </div>
                ) : <div className="text-center text-text-muted text-sm py-8">No escalated tickets in this period.</div>}
              </div>
            )}
          </div>
        )}
      </Modal>
    </motion.div>
  );
};
