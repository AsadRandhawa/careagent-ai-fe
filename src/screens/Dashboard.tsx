import * as React from "react";
import { motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Mail,
  Phone,
  Printer,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { SectionHeader } from "../components/SectionHeader";
import { Card } from "../components/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { useToast } from "../components/ToastProvider";
import { useAppStore } from "../store";

type Period = "today" | "week" | "month";
type LeadGroup = "new" | "hot" | "qualified" | "eliminated" | "not_replying";

type Lead = {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  channel?: string | null;
  interestLevel?: string | null;
  programInterest?: string | null;
  budget?: string | null;
  admissionEligibility?: string | null;
  qualificationStatus?: string | null;
  engagementStatus?: string | null;
  callStatus?: string | null;
  leadStatus?: string | null;
  handledBy?: string | null;
  reasons?: string | null;
  otherNotes?: string | null;
  eliminationReason?: string | null;
  qualificationReason?: string | null;
  createdAt?: string;
  updatedAt?: string;
  lastCustomerReplyAt?: string | null;
  lastOutgoingMessageAt?: string | null;
  followUpCycles?: unknown[];
  _count?: { followUpCycles?: number };
  auditLogs?: Array<{ id: string; action: string; reason?: string | null; createdAt: string }>;
};

type LeadStats = {
  counts: Record<LeadGroup, number>;
  overallTotalLeads: number;
  eliminationReasons?: Array<{ reason: string; count: number }>;
  period: Period;
  range: { start: string; end: string };
  timeZone: string;
};

const GROUPS: Array<{ key: LeadGroup; label: string }> = [
  { key: "new", label: "Total leads" },
  { key: "hot", label: "Hot" },
  { key: "qualified", label: "Qualified" },
  { key: "eliminated", label: "Eliminated" },
  { key: "not_replying", label: "Not replying" },
];

const PERIODS: Array<{ key: Period; label: string }> = [
  { key: "today", label: "Today" },
  { key: "week", label: "7 days" },
  { key: "month", label: "30 days" },
];

const apiUrl = (import.meta.env.VITE_API_URL || "https://careagent-ai-be-production.up.railway.app").replace(/\/+$/, "");

const formatDate = (value: string, timeZone: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(new Date(value));

const formatRange = (stats?: LeadStats) => {
  if (!stats) return "Loading report range...";
  const start = new Date(stats.range.start);
  const end = new Date(stats.range.end);
  const sameDay = formatDate(stats.range.start, stats.timeZone, { year: "numeric", month: "2-digit", day: "2-digit" })
    === formatDate(stats.range.end, stats.timeZone, { year: "numeric", month: "2-digit", day: "2-digit" });
  if (sameDay) {
    return formatDate(stats.range.start, stats.timeZone, {
      weekday: "short", year: "numeric", month: "short", day: "numeric",
    });
  }
  const startLabel = formatDate(stats.range.start, stats.timeZone, { month: "short", day: "numeric" });
  const endLabel = formatDate(stats.range.end, stats.timeZone, { month: "short", day: "numeric", year: "numeric" });
  return `${startLabel} to ${endLabel}`;
};

const formatMessageTime = (value?: string | null) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  }).format(new Date(value));
};

export const Dashboard = () => {
  const { token, ticketStats, fetchTicketStats } = useAppStore();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawPeriod = searchParams.get("period") || "today";
  const rawGroup = searchParams.get("group") || "hot";
  const period = PERIODS.some((item) => item.key === rawPeriod) ? rawPeriod as Period : "today";
  const group = GROUPS.some((item) => item.key === rawGroup) ? rawGroup as LeadGroup : "hot";
  const q = searchParams.get("q") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const sort = searchParams.get("sort") || "updatedAt:desc";
  const [stats, setStats] = React.useState<LeadStats | null>(null);
  const [leads, setLeads] = React.useState<Lead[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [selectedLead, setSelectedLead] = React.useState<Lead | null>(null);
  const [selectedLeadId, setSelectedLeadId] = React.useState<string | null>(null);
  const [isSavingLead, setIsSavingLead] = React.useState(false);
  const [editForm, setEditForm] = React.useState({
    name: "",
    phone: "",
    email: "",
    interestLevel: "",
    programInterest: "",
    budget: "",
    admissionEligibility: "",
    qualificationReason: "",
    eliminationReason: "",
    callStatus: "",
    leadStatus: "",
    handledBy: "",
    reasons: "",
    otherNotes: "",
  });

  const setParam = React.useCallback((key: string, value: string) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set(key, value);
      if (key !== "page") next.set("page", "1");
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const fetchReport = React.useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        period,
        group,
        page: String(page),
        pageSize: "25",
        sort,
      });
      if (q.trim()) params.set("q", q.trim());
      const [statsRes, listRes] = await Promise.all([
        fetch(`${apiUrl}/api/leads/stats?period=${period}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${apiUrl}/api/leads?${params}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (!statsRes.ok || !listRes.ok) throw new Error("Lead report request failed");
      const [nextStats, nextList] = await Promise.all([statsRes.json(), listRes.json()]);
      setStats(nextStats);
      setLeads(nextList.leads || []);
      setTotal(nextList.total || 0);
      setTotalPages(Math.max(1, nextList.totalPages || 1));
    } catch (err) {
      console.error("[Dashboard] Failed to load lead report:", err);
      toast("Failed to load lead report", "error");
    } finally {
      setIsLoading(false);
    }
  }, [token, period, group, page, sort, q, toast]);

  React.useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  React.useEffect(() => {
    if (token) fetchTicketStats(30);
  }, [token, fetchTicketStats]);

  const openLead = async (leadId: string) => {
    setSelectedLeadId(leadId);
    setSelectedLead(null);
    try {
      const res = await fetch(`${apiUrl}/api/leads/${leadId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Lead detail request failed");
      const detail: Lead = await res.json();
      setSelectedLead(detail);
      setEditForm({
        name: detail.name || "",
        phone: detail.phone || "",
        email: detail.email || "",
        interestLevel: detail.interestLevel || "",
        programInterest: detail.programInterest || "",
        budget: detail.budget || "",
        admissionEligibility: detail.admissionEligibility || "",
        qualificationReason: detail.qualificationReason || "",
        eliminationReason: detail.eliminationReason || "",
        callStatus: detail.callStatus || "",
        leadStatus: detail.leadStatus || "",
        handledBy: detail.handledBy || "",
        reasons: detail.reasons || "",
        otherNotes: detail.otherNotes || "",
      });
    } catch (err) {
      console.error("[Dashboard] Failed to load lead detail:", err);
      toast("Failed to load lead details", "error");
      setSelectedLeadId(null);
    }
  };

  const handleSaveLead = async () => {
    if (!selectedLead || !token) return;
    setIsSavingLead(true);
    try {
      const res = await fetch(`${apiUrl}/api/leads/${selectedLead.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) throw new Error("Failed to save lead");
      const updated = await res.json();
      setSelectedLead((prev) => (prev ? { ...prev, ...updated } : updated));
      setLeads((prev) => prev.map((l) => (l.id === selectedLead.id ? { ...l, ...updated } : l)));
      toast("Lead report updated", "success");
    } catch (err) {
      console.error("[Dashboard] Failed to save lead:", err);
      toast("Failed to save changes", "error");
    } finally {
      setIsSavingLead(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([fetchReport(), fetchTicketStats(30)]);
    setIsRefreshing(false);
  };

  const exportCsv = () => {
    if (leads.length === 0) {
      toast("No leads to export", "error");
      return;
    }
    const headers = ["Name", "Phone", "Email", "Channel", "Program", "Budget", "Eligibility", "Interest", "Qualification", "Engagement", "Call status", "Remarks", "Elimination reason"];
    const rows = leads.map((lead) => [
      lead.name,
      lead.phone || "",
      lead.email || "",
      lead.channel || "",
      lead.programInterest || "",
      lead.budget || "",
      lead.admissionEligibility || "",
      lead.interestLevel || "",
      lead.qualificationStatus || "",
      lead.engagementStatus || "",
      lead.callStatus || "",
      lead.otherNotes || "",
      lead.eliminationReason || "",
    ].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","));
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `lead-report-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const counts = stats?.counts || { new: 0, hot: 0, qualified: 0, eliminated: 0, not_replying: 0 };
  const selectedLeadLabel = GROUPS.find((item) => item.key === group)?.label || "Leads";

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 sm:p-8 max-w-[1600px] mx-auto">
      <SectionHeader
        title="Leads dashboard"
        subtitle={formatRange(stats)}
        actions={
          <>
            <Button size="sm" variant="ghost" icon={<RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />} onClick={handleRefresh} disabled={isRefreshing}>
              Refresh
            </Button>
            <Button size="sm" variant="ghost" icon={<Download size={14} />} onClick={exportCsv}>Export CSV</Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="inline-flex items-center gap-1 rounded-2xl border border-border-mid bg-surface p-1.5 shadow-sm">
          {PERIODS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setParam("period", item.key)}
              className={`px-4 py-2 rounded-xl text-[12px] font-semibold transition-all duration-150 ${
                period === item.key
                  ? "bg-brand text-white shadow-sm"
                  : "text-text-second hover:text-text-primary hover:bg-mist"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        {ticketStats && ticketStats.escalated > 0 && (
          <a
            href="/escalations"
            className="inline-flex items-center gap-1.5 rounded-full border border-danger/20 bg-danger-faint px-3.5 py-1.5 text-[12px] font-semibold text-danger hover:bg-danger/10 transition-colors"
          >
            {ticketStats.escalated} escalated
          </a>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        {GROUPS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setParam("group", item.key)}
            className={`rounded-card border p-4 text-left transition-colors ${group === item.key ? "border-brand bg-brand-faint" : "border-border-faint bg-surface hover:bg-mist"}`}
          >
            <span className="block text-[11px] font-bold uppercase tracking-wider text-text-muted">{item.label}</span>
            <span className={`block mt-1 text-[28px] font-bold ${group === item.key ? "text-brand" : "text-text-primary"}`}>{counts[item.key]}</span>
          </button>
        ))}
      </div>

      <Card variant="noPad" className="mb-6">
        <div className="p-4 border-b border-border-faint flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[14px] font-bold text-text-primary">{selectedLeadLabel}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                value={q}
                onChange={(event) => setParam("q", event.target.value)}
                placeholder="Search name, phone, email"
                className="w-64 max-w-full rounded-lg border border-border-mid bg-surface py-2 pl-9 pr-3 text-[12px]"
              />
            </label>
            <select value={sort} onChange={(event) => setParam("sort", event.target.value)} className="rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]">
              <option value="updatedAt:desc">Recently updated</option>
              <option value="createdAt:desc">Newest leads</option>
              <option value="name:asc">Name A-Z</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-border-faint text-left text-[10px] uppercase tracking-wide text-text-muted">
                <th className="p-3 font-semibold">Lead</th>
                <th className="p-3 font-semibold">Program</th>
                <th className="p-3 font-semibold">Budget</th>
                <th className="p-3 font-semibold">Eligibility</th>
                <th className="p-3 font-semibold">Follow-ups</th>
                <th className="p-3 font-semibold">Call status</th>
                <th className="p-3 font-semibold">Remarks</th>
                <th className="p-3 font-semibold">Last message</th>
                <th className="p-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="p-10 text-center text-text-muted">Loading leads...</td></tr>
              ) : leads.length === 0 ? (
                <tr><td colSpan={9} className="p-10 text-center text-text-muted">No leads in this group.</td></tr>
              ) : leads.map((lead) => (
                <tr key={lead.id} onClick={() => openLead(lead.id)} className="border-b border-border-faint/60 cursor-pointer hover:bg-mist">
                  <td className="p-3">
                    <div className="font-semibold text-text-primary">{lead.name}</div>
                    <div className="text-[11px] text-text-muted">{lead.phone || lead.email || "No contact details"}</div>
                  </td>
                  <td className="p-3">{lead.programInterest || "—"}</td>
                  <td className="p-3">{lead.budget || "—"}</td>
                  <td className="p-3">{lead.admissionEligibility || "—"}</td>
                  <td className="p-3">{lead._count?.followUpCycles ?? lead.followUpCycles?.length ?? 0}</td>
                  <td className="p-3">{lead.callStatus || "—"}</td>
                  <td className="p-3 max-w-[200px] truncate text-text-second" title={lead.otherNotes || ""}>{lead.otherNotes || "—"}</td>
                  <td className="p-3 whitespace-nowrap">{formatMessageTime(lead.lastOutgoingMessageAt || lead.lastCustomerReplyAt)}</td>
                  <td className="p-3">
                    {lead.phone ? (
                      <a href={`tel:${lead.phone}`} onClick={(event) => event.stopPropagation()} className="inline-flex items-center gap-1 text-brand font-semibold">
                        <Phone size={13} /> Call
                      </a>
                    ) : lead.email ? (
                      <a href={`mailto:${lead.email}`} onClick={(event) => event.stopPropagation()} className="inline-flex items-center gap-1 text-brand font-semibold">
                        <Mail size={13} /> Email
                      </a>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 flex items-center justify-between text-[12px] text-text-muted">
          <span>{total} leads · page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" disabled={page <= 1} icon={<ChevronLeft size={14} />} onClick={() => setParam("page", String(page - 1))}>Previous</Button>
            <Button size="sm" variant="ghost" disabled={page >= totalPages} icon={<ChevronRight size={14} />} onClick={() => setParam("page", String(page + 1))}>Next</Button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[14px] font-bold text-text-primary">Report for this period</h2>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" icon={<Download size={14} />} onClick={exportCsv}>Export</Button>
            <Button size="sm" variant="ghost" icon={<Printer size={14} />} onClick={() => window.print()}>Print</Button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {GROUPS.map((item) => (
            <div key={item.key} className="rounded-xl border border-border-faint p-3">
              <span className="text-[11px] text-text-muted">{item.label}</span>
              <strong className="block text-xl text-text-primary">{counts[item.key]}</strong>
            </div>
          ))}
        </div>
        {stats?.eliminationReasons?.length ? (
          <div className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-text-muted mb-2">Elimination reasons</p>
            <ul className="space-y-1 text-[12px] text-text-second">
              {stats.eliminationReasons.map((item) => <li key={item.reason}>{item.reason} — {item.count}</li>)}
            </ul>
          </div>
        ) : null}
      </Card>

      {selectedLeadId && (
        <div className="fixed inset-0 z-50 bg-navy/40 flex justify-end">
          <div className="w-full sm:w-[520px] h-full bg-surface shadow-modal overflow-y-auto">
            <div className="sticky top-0 bg-surface border-b border-border-faint p-4 flex items-center justify-between">
              <h2 className="font-bold text-text-primary">Lead report</h2>
              <button type="button" aria-label="Close lead report" onClick={() => setSelectedLeadId(null)}><X size={18} /></button>
            </div>
            {!selectedLead ? (
              <div className="p-8 text-center text-text-muted">Loading lead...</div>
            ) : (
              <div className="p-5 space-y-5">
                <div>
                  <h3 className="text-xl font-bold text-text-primary">{selectedLead.name}</h3>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedLead.qualificationStatus && <Badge variant="brand" size="xs">{selectedLead.qualificationStatus}</Badge>}
                    {selectedLead.engagementStatus && <Badge variant="default" size="xs">{selectedLead.engagementStatus}</Badge>}
                  </div>
                </div>
                <section>
                  <h4 className="text-[11px] uppercase tracking-wide font-bold text-text-muted mb-2">Contact</h4>
                  <div className="space-y-1 text-[13px] text-text-second">
                    <div>{selectedLead.phone || "No phone"}</div>
                    <div>{selectedLead.email || "No email"}</div>
                    <div>Channel: {selectedLead.channel || "—"}</div>
                    <div>First message: {formatMessageTime(selectedLead.createdAt)}</div>
                    <div>Last message: {formatMessageTime(selectedLead.lastOutgoingMessageAt || selectedLead.lastCustomerReplyAt)}</div>
                  </div>
                </section>
                <section>
                  <h4 className="text-[11px] uppercase tracking-wide font-bold text-text-muted mb-2">Interest</h4>
                  <div className="grid grid-cols-2 gap-3 text-[13px]">
                    <div><span className="text-text-muted">Level</span><strong className="block">{selectedLead.interestLevel || "—"}</strong></div>
                    <div><span className="text-text-muted">Program</span><strong className="block">{selectedLead.programInterest || "—"}</strong></div>
                    <div><span className="text-text-muted">Budget</span><strong className="block">{selectedLead.budget || "—"}</strong></div>
                    <div><span className="text-text-muted">Eligibility</span><strong className="block">{selectedLead.admissionEligibility || "—"}</strong></div>
                  </div>
                </section>
                {selectedLead.eliminationReason && (
                  <section>
                    <h4 className="text-[11px] uppercase tracking-wide font-bold text-text-muted mb-2">Elimination reason</h4>
                    <p className="text-[13px] text-text-second">{selectedLead.eliminationReason}</p>
                  </section>
                )}
                <section className="space-y-3 border-t border-border-faint pt-4">
                  <h4 className="text-[11px] uppercase tracking-wide font-bold text-text-muted">Edit full lead report</h4>
                  <label className="block text-[12px]">
                    <span className="block text-text-muted mb-1 font-medium">Name</span>
                    <input
                      value={editForm.name}
                      onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                      className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                    />
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block text-[12px]">
                      <span className="block text-text-muted mb-1 font-medium">Phone</span>
                      <input
                        value={editForm.phone}
                        onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                        className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                      />
                    </label>
                    <label className="block text-[12px]">
                      <span className="block text-text-muted mb-1 font-medium">Email</span>
                      <input
                        value={editForm.email}
                        onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                        className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block text-[12px]">
                      <span className="block text-text-muted mb-1 font-medium">Interest level</span>
                      <select
                        value={editForm.interestLevel}
                        onChange={(e) => setEditForm((f) => ({ ...f, interestLevel: e.target.value }))}
                        className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                      >
                        <option value="">Not set</option>
                        <option value="Hot">Hot</option>
                        <option value="Warm">Warm</option>
                        <option value="Cold">Cold</option>
                      </select>
                    </label>
                    <label className="block text-[12px]">
                      <span className="block text-text-muted mb-1 font-medium">Program</span>
                      <input
                        value={editForm.programInterest}
                        onChange={(e) => setEditForm((f) => ({ ...f, programInterest: e.target.value }))}
                        className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block text-[12px]">
                      <span className="block text-text-muted mb-1 font-medium">Budget</span>
                      <input
                        value={editForm.budget}
                        onChange={(e) => setEditForm((f) => ({ ...f, budget: e.target.value }))}
                        className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                      />
                    </label>
                    <label className="block text-[12px]">
                      <span className="block text-text-muted mb-1 font-medium">Eligibility</span>
                      <input
                        value={editForm.admissionEligibility}
                        onChange={(e) => setEditForm((f) => ({ ...f, admissionEligibility: e.target.value }))}
                        className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block text-[12px]">
                      <span className="block text-text-muted mb-1 font-medium">Call status</span>
                      <select
                        value={editForm.callStatus}
                        onChange={(e) => setEditForm((f) => ({ ...f, callStatus: e.target.value }))}
                        className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                      >
                        <option value="">Not set</option>
                        <option value="Called">Called</option>
                        <option value="No Answer">No Answer</option>
                        <option value="Follow Up">Follow Up</option>
                        <option value="Interested">Interested</option>
                        <option value="Not Interested">Not Interested</option>
                      </select>
                    </label>
                    <label className="block text-[12px]">
                      <span className="block text-text-muted mb-1 font-medium">Lead status</span>
                      <input
                        value={editForm.leadStatus}
                        onChange={(e) => setEditForm((f) => ({ ...f, leadStatus: e.target.value }))}
                        placeholder="e.g. Contacted, Enrolled"
                        className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                      />
                    </label>
                  </div>
                  <label className="block text-[12px]">
                    <span className="block text-text-muted mb-1 font-medium">Handled by</span>
                    <input
                      value={editForm.handledBy}
                      onChange={(e) => setEditForm((f) => ({ ...f, handledBy: e.target.value }))}
                      placeholder="Agent name"
                      className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                    />
                  </label>
                  <label className="block text-[12px]">
                    <span className="block text-text-muted mb-1 font-medium">Qualification reason</span>
                    <input
                      value={editForm.qualificationReason}
                      onChange={(e) => setEditForm((f) => ({ ...f, qualificationReason: e.target.value }))}
                      className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                    />
                  </label>
                  <label className="block text-[12px]">
                    <span className="block text-text-muted mb-1 font-medium">Elimination reason</span>
                    <input
                      value={editForm.eliminationReason}
                      onChange={(e) => setEditForm((f) => ({ ...f, eliminationReason: e.target.value }))}
                      className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                    />
                  </label>
                  <label className="block text-[12px]">
                    <span className="block text-text-muted mb-1 font-medium">Reason / outcome</span>
                    <input
                      value={editForm.reasons}
                      onChange={(e) => setEditForm((f) => ({ ...f, reasons: e.target.value }))}
                      placeholder="Short reason or outcome"
                      className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
                    />
                  </label>
                  <label className="block text-[12px]">
                    <span className="block text-text-muted mb-1 font-medium">Remarks / notes</span>
                    <textarea
                      rows={3}
                      value={editForm.otherNotes}
                      onChange={(e) => setEditForm((f) => ({ ...f, otherNotes: e.target.value }))}
                      placeholder="Add remarks about this lead..."
                      className="w-full rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px] resize-y"
                    />
                  </label>
                  <div className="flex justify-end">
                    <Button size="sm" variant="primary" onClick={handleSaveLead} disabled={isSavingLead}>
                      {isSavingLead ? "Saving..." : "Save changes"}
                    </Button>
                  </div>
                </section>
                <section>
                  <h4 className="text-[11px] uppercase tracking-wide font-bold text-text-muted mb-2">Audit history</h4>
                  {selectedLead.auditLogs?.length ? (
                    <ul className="space-y-2 text-[12px] text-text-second">
                      {selectedLead.auditLogs.map((log) => <li key={log.id}>{log.action} — {formatMessageTime(log.createdAt)}{log.reason ? ` · ${log.reason}` : ""}</li>)}
                    </ul>
                  ) : <p className="text-[12px] text-text-muted">No audit entries.</p>}
                </section>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};
