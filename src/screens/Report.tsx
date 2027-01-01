import * as React from "react";
import { SectionHeader } from "../components/SectionHeader";
import { MetricCard } from "../components/MetricCard";
import { Card } from "../components/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import {
  Users,
  Flame,
  Mail,
  TrendingUp,
  Calendar,
  Filter,
  MessageSquare,
  ArrowUpRight,
  Download,
  ChevronDown,
  ChevronUp,
  Phone,
  Search,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppStore } from "../store";

export type Lead = {
  id: string;
  ticketId: string;
  name: string;
  phone: string | null;
  email: string | null;
  channel?: string | null;
  interestLevel: string | null;
  qualificationStatus?: string | null;
  engagementStatus?: string | null;
  qualificationReason?: string | null;
  eliminationReason?: string | null;
  lostReason?: string | null;
  admissionEligibility: string | null;
  budget: string | null;
  programInterest: string | null;
  keyConcerns: string | null;
  callStatus: string | null;
  reasons: string | null;
  leadStatus: string;
  handledBy: string | null;
  otherNotes: string | null;
  updatedAt: string;
  createdAt: string;
  lastCustomerReplyAt?: string | null;
  lastOutgoingMessageAt?: string | null;
  requiresCustomerReply?: boolean;
  followUpEligible?: boolean;
  followUpOptOut?: boolean;
};

const INTEREST_BADGE: Record<string, "danger" | "warn" | "default" | "brand"> = {
  Hot: "danger",
  Warm: "warn",
  Cold: "default",
  "Not Eligible": "default",
};

const LEAD_STATUS_OPTIONS = ["New", "Nourishing", "Fee Submitted", "Lost"];
const CALL_STATUS_OPTIONS = ["", "Not Answered", "Connected", "Voicemail", "Wrong Number"];

export type LeadMetricKey = "total" | "hot" | "email" | "feeSubmitted";

export const LEAD_PREDICATES: Record<LeadMetricKey, (lead: Lead) => boolean> = {
  total: (_l: Lead) => true,
  hot: (l: Lead) => l.interestLevel === "Hot",
  email: (l: Lead) => Boolean(l.email && l.email.trim()),
  feeSubmitted: (l: Lead) => l.leadStatus === "Fee Submitted",
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};

const LEAD_METRIC_CONFIG: Record<LeadMetricKey, { title: string; subtext: string; icon: React.ReactNode }> = {
  total: {
    title: "Total Leads",
    subtext: "Qualifying conversations",
    icon: <Users size={16} />,
  },
  hot: {
    title: "Hot Leads",
    subtext: "Ready to follow up",
    icon: <Flame size={16} className="text-danger" />,
  },
  email: {
    title: "With Email",
    subtext: "Have contact email",
    icon: <Mail size={16} />,
  },
  feeSubmitted: {
    title: "Fee Submitted",
    subtext: "Converted so far",
    icon: <TrendingUp size={16} className="text-success" />,
  },
};

export const Report = () => {
  const navigate = useNavigate();
  const { token } = useAppStore();
  const [leads, setLeads] = React.useState<Lead[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [days, setDays] = React.useState(30);
  const [activeModalMetric, setActiveModalMetric] = React.useState<LeadMetricKey | null>(null);
  const [expandedLeadId, setExpandedLeadId] = React.useState<string | null>(null);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [channelFilter, setChannelFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState("updated");

  const apiUrl = (import.meta.env.VITE_API_URL || "https://careagent-ai-be-production.up.railway.app").replace(/\/+$/, "");

  const fetchLeads = React.useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/leads?days=${days}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setLeads(await res.json());
    } catch (err) {
      console.error("[Report] Failed to fetch leads:", err);
    } finally {
      setIsLoading(false);
    }
  }, [token, apiUrl, days]);

  React.useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Updates a human-editable field. Optimistic — the row updates
  // immediately in the UI, then syncs to the server; if the save fails,
  // the field is reverted and a fresh fetch corrects the whole list rather
  // than leaving the UI showing something the server never actually saved.
  const updateLeadField = async (leadId: string, field: keyof Lead, value: string) => {
    const previous = leads;
    setLeads(prev => prev.map(l => (l.id === leadId ? { ...l, [field]: value } : l)));
    setSavingId(leadId);
    try {
      const res = await fetch(`${apiUrl}/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ [field]: value }),
      });
      if (!res.ok) throw new Error("Save failed");
    } catch (err) {
      console.error("[Report] Failed to save lead field:", err);
      setLeads(previous); // revert optimistic update
      fetchLeads(); // reconcile with the server's actual state
    } finally {
      setSavingId(null);
    }
  };

  const channels = React.useMemo(
    () => Array.from(new Set(leads.map(lead => lead.channel).filter((channel): channel is string => Boolean(channel)))).sort(),
    [leads],
  );
  const filteredLeads = React.useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return leads
      .filter(lead => channelFilter === "all" || lead.channel === channelFilter)
      .filter(lead => statusFilter === "all" || lead.leadStatus === statusFilter)
      .filter(lead => !query || [
        lead.name,
        lead.phone,
        lead.email,
        lead.programInterest,
        lead.keyConcerns,
        lead.otherNotes,
      ].some(value => value?.toLowerCase().includes(query)))
      .sort((a, b) => {
        if (sortBy === "name") return a.name.localeCompare(b.name);
        if (sortBy === "status") return a.leadStatus.localeCompare(b.leadStatus);
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [leads, channelFilter, statusFilter, searchTerm, sortBy]);

  const exportCsv = () => {
    if (filteredLeads.length === 0) return;

    const headers = [
      "Name", "Phone", "Email", "Channel", "Interest Level", "Qualification Status",
      "Engagement Status", "Qualification Reason", "Elimination Reason", "Eligibility",
      "Budget", "Program", "Key Concerns", "Call Status", "Lead Status", "Handled By",
      "Notes", "Created At", "Updated At",
    ];
    const rows = filteredLeads.map(lead => [
      lead.name,
      lead.phone,
      lead.email,
      lead.channel,
      lead.interestLevel,
      lead.qualificationStatus,
      lead.engagementStatus,
      lead.qualificationReason,
      lead.eliminationReason || lead.lostReason,
      lead.admissionEligibility,
      lead.budget,
      lead.programInterest,
      lead.keyConcerns,
      lead.callStatus,
      lead.leadStatus,
      lead.handledBy,
      lead.otherNotes,
      lead.createdAt,
      lead.updatedAt,
    ].map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","));
    const blob = new Blob(["\uFEFF", headers.join(","), "\n", ...rows.map(row => `${row}\n`)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `lead-report-${days}-days-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const totalCount = leads.filter(LEAD_PREDICATES.total).length;
  const hotCount = leads.filter(LEAD_PREDICATES.hot).length;
  const withEmailCount = leads.filter(LEAD_PREDICATES.email).length;
  const feeSubmittedCount = leads.filter(LEAD_PREDICATES.feeSubmitted).length;

  const dateRangeLabel = React.useMemo(() => {
    const end = new Date();
    const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const formatDate = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return `Last ${days} days (${formatDate(start)} – ${formatDate(end)})`;
  }, [days]);

  const modalLeads = activeModalMetric ? leads.filter(LEAD_PREDICATES[activeModalMetric]) : [];

  return (
    <div className="p-8 max-w-[1600px] mx-auto">
      <div className="flex items-center justify-between">
        <SectionHeader
          title="Detailed lead report"
          subtitle={`Full lead register for the last ${days} days. The Dashboard is the quick pipeline overview.`}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="sm" variant={days === 30 ? "primary" : "ghost"} icon={<Calendar size={14} />} onClick={() => setDays(30)}>
            30 Days
          </Button>
          <Button size="sm" variant={days === 7 ? "primary" : "ghost"} icon={<Filter size={14} />} onClick={() => setDays(7)}>
            7 Days
          </Button>
          <Button size="sm" variant="ghost" icon={<Download size={14} />} onClick={exportCsv} disabled={isLoading || filteredLeads.length === 0}>
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 mt-6">
        <MetricCard
          label="Total Leads"
          value={String(totalCount)}
          subtext="Qualifying conversations"
          icon={<Users size={16} />}
          loading={isLoading && leads.length === 0}
          onClick={() => setActiveModalMetric("total")}
        />
        <MetricCard
          label="Hot Leads"
          value={String(hotCount)}
          subtext="Ready to follow up"
          icon={<Flame size={16} className="text-danger" />}
          loading={isLoading && leads.length === 0}
          onClick={() => setActiveModalMetric("hot")}
        />
        <MetricCard
          label="With Email"
          value={String(withEmailCount)}
          subtext="Have contact email"
          icon={<Mail size={16} />}
          loading={isLoading && leads.length === 0}
          onClick={() => setActiveModalMetric("email")}
        />
        <MetricCard
          label="Fee Submitted"
          value={String(feeSubmittedCount)}
          subtext="Converted so far"
          icon={<TrendingUp size={16} className="text-success" />}
          loading={isLoading && leads.length === 0}
          onClick={() => setActiveModalMetric("feeSubmitted")}
        />
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-border-faint p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[14px] font-bold text-text-primary">Lead records</h2>
            <p className="mt-1 text-[11px] text-text-muted">
              Showing {filteredLeads.length} of {leads.length} leads · expand a row for full details and editing
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[220px] flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={searchTerm}
                onChange={event => setSearchTerm(event.target.value)}
                placeholder="Search name, contact, program..."
                aria-label="Search lead records"
                className="w-full rounded-lg border border-border-mid bg-surface py-2 pl-9 pr-3 text-[12px] outline-none focus:border-brand"
              />
            </label>
            <select
              value={channelFilter}
              onChange={event => setChannelFilter(event.target.value)}
              aria-label="Filter by channel"
              className="rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
            >
              <option value="all">All channels</option>
              {channels.map(channel => <option key={channel} value={channel}>{channel}</option>)}
            </select>
            <select
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
              aria-label="Filter by lead status"
              className="rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
            >
              <option value="all">All statuses</option>
              {LEAD_STATUS_OPTIONS.map(status => <option key={status} value={status}>{status}</option>)}
            </select>
            <select
              value={sortBy}
              onChange={event => setSortBy(event.target.value)}
              aria-label="Sort lead records"
              className="rounded-lg border border-border-mid bg-surface px-3 py-2 text-[12px]"
            >
              <option value="updated">Recently updated</option>
              <option value="name">Name A–Z</option>
              <option value="status">Lead status</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-text-muted">Loading lead records...</div>
        ) : leads.length === 0 ? (
          <div className="py-12 text-center text-sm text-text-muted">
            No qualified leads yet. Leads appear when a conversation includes an academic aggregate, program interest, or budget preference.
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="py-12 text-center text-sm text-text-muted">
            No leads match these search and filter choices.{" "}
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setChannelFilter("all");
                setStatusFilter("all");
              }}
              className="font-semibold text-brand hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[12px]">
              <thead className="sticky top-0 z-10 bg-surface">
                <tr className="border-b border-border-faint text-left text-[10px] uppercase tracking-wide text-text-muted">
                  <th className="px-4 py-3 font-semibold">Lead</th>
                  <th className="px-4 py-3 font-semibold">Channel</th>
                  <th className="px-4 py-3 font-semibold">Interest</th>
                  <th className="px-4 py-3 font-semibold">Program</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Handled by</th>
                  <th className="px-4 py-3 font-semibold">Updated</th>
                  <th className="px-4 py-3 text-right font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-faint/70">
                {filteredLeads.map(lead => {
                  const isExpanded = expandedLeadId === lead.id;
                  const statusVariant = lead.leadStatus === "Fee Submitted"
                    ? "brand"
                    : lead.leadStatus === "Lost"
                      ? "danger"
                      : lead.leadStatus === "Nourishing"
                        ? "warn"
                        : "default";
                  return (
                    <React.Fragment key={lead.id}>
                      <tr className={`transition-colors hover:bg-mist/60 ${savingId === lead.id ? "opacity-60" : ""}`}>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-text-primary">{lead.name}</div>
                          <div className="mt-0.5 text-[11px] text-text-muted">{lead.phone || lead.email || "No contact details"}</div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="default" size="xs">{lead.channel || "Unknown"}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          {lead.interestLevel
                            ? <Badge variant={INTEREST_BADGE[lead.interestLevel] || "default"} size="xs">{lead.interestLevel}</Badge>
                            : <span className="text-text-muted">—</span>}
                        </td>
                        <td className="px-4 py-3 text-text-second">{lead.programInterest || "—"}</td>
                        <td className="px-4 py-3">
                          <Badge variant={statusVariant} size="xs">{lead.leadStatus || "New"}</Badge>
                        </td>
                        <td className="px-4 py-3 text-text-second">{lead.handledBy || "Unassigned"}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-text-muted">{formatDateTime(lead.updatedAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-controls={`lead-details-${lead.id}`}
                            onClick={() => setExpandedLeadId(isExpanded ? null : lead.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-brand transition-colors hover:bg-brand-faint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                          >
                            {isExpanded ? "Hide" : "View"}
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr id={`lead-details-${lead.id}`} className="bg-mist/40">
                          <td colSpan={8} className="p-4">
                            <div className="grid gap-4 xl:grid-cols-[1.1fr_1.1fr_1fr]">
                              <section className="rounded-xl border border-border-faint bg-surface p-4">
                                <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wide text-text-muted">Qualification details</h3>
                                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[12px]">
                                  <div><dt className="text-text-muted">Eligibility</dt><dd className="mt-0.5 font-medium text-text-primary">{lead.admissionEligibility || "Not recorded"}</dd></div>
                                  <div><dt className="text-text-muted">Budget</dt><dd className="mt-0.5 font-medium text-text-primary">{lead.budget || "Not recorded"}</dd></div>
                                  <div><dt className="text-text-muted">Qualification</dt><dd className="mt-0.5 font-medium text-text-primary">{lead.qualificationStatus || "New"}</dd></div>
                                  <div><dt className="text-text-muted">Engagement</dt><dd className="mt-0.5 font-medium text-text-primary">{lead.engagementStatus || "Active"}</dd></div>
                                  <div className="col-span-2"><dt className="text-text-muted">Qualification reason</dt><dd className="mt-0.5 text-text-primary">{lead.qualificationReason || "—"}</dd></div>
                                  <div className="col-span-2"><dt className="text-text-muted">Key concerns</dt><dd className="mt-0.5 text-text-primary">{lead.keyConcerns || "—"}</dd></div>
                                  <div className="col-span-2"><dt className="text-text-muted">Lead reason / outcome</dt><dd className="mt-0.5 text-text-primary">{lead.reasons || "—"}</dd></div>
                                  {(lead.eliminationReason || lead.lostReason) && (
                                    <div className="col-span-2"><dt className="text-text-muted">Outcome reason</dt><dd className="mt-0.5 text-text-primary">{lead.eliminationReason || lead.lostReason}</dd></div>
                                  )}
                                </dl>
                              </section>

                              <section className="rounded-xl border border-border-faint bg-surface p-4">
                                <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wide text-text-muted">Timeline & contact</h3>
                                <dl className="space-y-3 text-[12px]">
                                  <div><dt className="text-text-muted">Phone</dt><dd className="mt-0.5 text-text-primary">{lead.phone || "—"}</dd></div>
                                  <div><dt className="text-text-muted">Email</dt><dd className="mt-0.5 break-all text-text-primary">{lead.email || "—"}</dd></div>
                                  <div><dt className="text-text-muted">Created</dt><dd className="mt-0.5 text-text-primary">{formatDateTime(lead.createdAt)}</dd></div>
                                  <div><dt className="text-text-muted">Last customer reply</dt><dd className="mt-0.5 text-text-primary">{formatDateTime(lead.lastCustomerReplyAt)}</dd></div>
                                  <div><dt className="text-text-muted">Last agent message</dt><dd className="mt-0.5 text-text-primary">{formatDateTime(lead.lastOutgoingMessageAt)}</dd></div>
                                  <div className="flex flex-wrap gap-2 pt-1">
                                    {lead.phone && <a href={`tel:${lead.phone}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border-mid px-2.5 py-1.5 font-medium text-brand hover:bg-brand-faint"><Phone size={13} /> Call</a>}
                                    {lead.email && <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-1.5 rounded-lg border border-border-mid px-2.5 py-1.5 font-medium text-brand hover:bg-brand-faint"><Mail size={13} /> Email</a>}
                                    {lead.ticketId && <button type="button" onClick={() => navigate(`/inbox?ticketId=${lead.ticketId}`)} className="inline-flex items-center gap-1.5 rounded-lg border border-border-mid px-2.5 py-1.5 font-medium text-brand hover:bg-brand-faint"><MessageSquare size={13} /> View chat</button>}
                                  </div>
                                </dl>
                              </section>

                              <section className="rounded-xl border border-border-faint bg-surface p-4">
                                <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wide text-text-muted">Follow-up & agent notes</h3>
                                <div className="mb-3 flex flex-wrap gap-2 text-[11px]">
                                  <Badge variant={lead.requiresCustomerReply ? "warn" : "default"} size="xs">
                                    {lead.requiresCustomerReply ? "Reply needed" : "No reply pending"}
                                  </Badge>
                                  <Badge variant={lead.followUpEligible ? "brand" : "default"} size="xs">
                                    {lead.followUpEligible ? "Follow-up eligible" : "Follow-up inactive"}
                                  </Badge>
                                  {lead.followUpOptOut && <Badge variant="danger" size="xs">Opted out</Badge>}
                                </div>
                                <div className="space-y-3">
                                  <label className="block text-[11px] font-medium text-text-muted">
                                    Call status
                                    <select
                                      value={lead.callStatus || ""}
                                      onChange={event => updateLeadField(lead.id, "callStatus", event.target.value)}
                                      className="mt-1 w-full rounded-lg border border-border-mid bg-surface px-2.5 py-2 text-[12px] text-text-primary outline-none focus:border-brand"
                                    >
                                      {CALL_STATUS_OPTIONS.map(option => <option key={option} value={option}>{option || "Not set"}</option>)}
                                    </select>
                                  </label>
                                  <label className="block text-[11px] font-medium text-text-muted">
                                    Lead status
                                    <select
                                      value={lead.leadStatus || "New"}
                                      onChange={event => updateLeadField(lead.id, "leadStatus", event.target.value)}
                                      className="mt-1 w-full rounded-lg border border-border-mid bg-surface px-2.5 py-2 text-[12px] text-text-primary outline-none focus:border-brand"
                                    >
                                      {LEAD_STATUS_OPTIONS.map(status => <option key={status} value={status}>{status}</option>)}
                                    </select>
                                  </label>
                                  <label className="block text-[11px] font-medium text-text-muted">
                                    Handled by
                                    <input
                                      type="text"
                                      defaultValue={lead.handledBy || ""}
                                      onBlur={event => event.target.value !== (lead.handledBy || "") && updateLeadField(lead.id, "handledBy", event.target.value)}
                                      placeholder="Assign an agent"
                                      className="mt-1 w-full rounded-lg border border-border-mid bg-surface px-2.5 py-2 text-[12px] text-text-primary outline-none focus:border-brand"
                                    />
                                  </label>
                                  <label className="block text-[11px] font-medium text-text-muted">
                                    Notes
                                    <textarea
                                      rows={3}
                                      defaultValue={lead.otherNotes || ""}
                                      onBlur={event => event.target.value !== (lead.otherNotes || "") && updateLeadField(lead.id, "otherNotes", event.target.value)}
                                      placeholder="Add an internal note..."
                                      className="mt-1 w-full resize-y rounded-lg border border-border-mid bg-surface px-2.5 py-2 text-[12px] text-text-primary outline-none focus:border-brand"
                                    />
                                  </label>
                                </div>
                              </section>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ── Lead Metric Details Modal ───────────────────────────────── */}
      <Modal
        isOpen={activeModalMetric !== null}
        onClose={() => setActiveModalMetric(null)}
        title={activeModalMetric ? LEAD_METRIC_CONFIG[activeModalMetric].title : "Leads"}
        description={`${dateRangeLabel} • ${modalLeads.length} leads matching`}
        maxWidth="max-w-4xl"
      >
        {modalLeads.length === 0 ? (
          <div className="text-center text-text-muted text-sm py-12">No leads match yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="border-b border-border-faint text-left text-text-muted uppercase tracking-wide text-[10px]">
                  <th className="py-2.5 pr-4 font-semibold">Name</th>
                  <th className="py-2.5 pr-4 font-semibold">Email</th>
                  <th className="py-2.5 pr-4 font-semibold">Phone</th>
                  <th className="py-2.5 pr-4 font-semibold">Interest</th>
                  <th className="py-2.5 pr-4 font-semibold">Program</th>
                  <th className="py-2.5 pr-4 font-semibold">Budget</th>
                  <th className="py-2.5 pr-4 font-semibold">Eligibility</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 pr-4 font-semibold">Call Status</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Conversation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-faint/50">
                {modalLeads.map((l) => (
                  <tr key={l.id} className="hover:bg-surface-high/40 transition-colors">
                    <td className="py-2.5 pr-4 font-medium text-text-primary whitespace-nowrap">{l.name}</td>
                    <td className="py-2.5 pr-4 text-text-second whitespace-nowrap">{l.email || "—"}</td>
                    <td className="py-2.5 pr-4 text-text-second whitespace-nowrap font-mono text-[11px]">{l.phone || "—"}</td>
                    <td className="py-2.5 pr-4">
                      {l.interestLevel ? (
                        <Badge variant={INTEREST_BADGE[l.interestLevel] || "default"} size="xs">{l.interestLevel}</Badge>
                      ) : "—"}
                    </td>
                    <td className="py-2.5 pr-4 text-text-second whitespace-nowrap">{l.programInterest || "—"}</td>
                    <td className="py-2.5 pr-4 text-text-second whitespace-nowrap">{l.budget || "—"}</td>
                    <td className="py-2.5 pr-4">
                      {l.admissionEligibility ? (
                        <Badge variant={l.admissionEligibility === "Eligible" ? "brand" : "danger"} size="xs">
                          {l.admissionEligibility}
                        </Badge>
                      ) : "—"}
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge variant="default" size="xs">{l.leadStatus}</Badge>
                    </td>
                    <td className="py-2.5 pr-4 text-text-second whitespace-nowrap">{l.callStatus || "—"}</td>
                    <td className="py-2.5 pr-4 text-right whitespace-nowrap">
                      {l.ticketId ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveModalMetric(null);
                            navigate(`/inbox?ticketId=${l.ticketId}`);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                        >
                          <MessageSquare size={12} />
                          <span>View Chat</span>
                        </button>
                      ) : (
                        <span className="text-text-muted text-[11px]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
};
