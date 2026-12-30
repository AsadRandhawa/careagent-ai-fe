import * as React from "react";
import { motion } from "motion/react";
import { RefreshCw, Sparkles } from "lucide-react";
import { SectionHeader } from "../components/SectionHeader";
import { Card } from "../components/Card";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { useAppStore } from "../store";
import { useNavigate } from "react-router-dom";
import { openPaddleCheckout } from "../paddle";
import {
  CatalogPlan,
  Interval,
  PlanCatalog,
  fetchPlanCatalog,
  formatPlanPrice,
} from "../plans";

type BillingSummary = {
  subscriptions: Array<{
    planKey: string;
    name: string;
    deployment: string;
    interval: string;
    currency: string;
    amount: number | null;
    status: string;
    provider: string;
    currentPeriodEnd: string | null;
    trialEndsAt: string | null;
    cancelAtPeriodEnd: boolean;
  }>;
  addOns: Array<{ key: string; quantity: number; status: string }>;
  usage: { replies: { used: number; limit: number | null; resetsAt: string } };
  channels: { used: number; limit: number | null };
  aiProvider: "openai" | "local";
};

const apiUrl = () =>
  (import.meta.env.VITE_API_URL || "https://careagent-ai-be-production.up.railway.app").replace(/\/+$/, "");

const formatDate = (value: string | null) =>
  value ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value)) : "—";

export const Billing = () => {
  const { token } = useAppStore();
  const navigate = useNavigate();
  const [catalog, setCatalog] = React.useState<PlanCatalog | null>(null);
  const [summary, setSummary] = React.useState<BillingSummary | null>(null);
  const [error, setError] = React.useState("");
  const [retry, setRetry] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [setupLoading, setSetupLoading] = React.useState<string | null>(null);
  const [interval, setInterval] = React.useState<Interval>("monthly");

  React.useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setError("");
    Promise.all([
      fetchPlanCatalog(controller.signal),
      fetch(`${apiUrl()}/api/billing/summary`, {
        signal: controller.signal,
        headers: { Authorization: `Bearer ${token}` },
      }).then(async res => {
        if (!res.ok) throw new Error("Failed to load billing summary");
        return res.json();
      }),
    ])
      .then(([nextCatalog, nextSummary]) => {
        setCatalog(nextCatalog);
        setSummary(nextSummary);
      })
      .catch(err => {
        if (err?.name !== "AbortError") setError("Unable to load current billing data.");
      });
    return () => controller.abort();
  }, [token, retry]);

  const currentSubscription = summary?.subscriptions?.[0];
  const currentPlanKey = currentSubscription?.planKey || "startup";

  const handleCheckout = async (planKey: string) => {
    setLoading(true);
    try {
      if (!token) throw new Error("Please sign in again before checking out.");
      await openPaddleCheckout(token, planKey, interval);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout unavailable");
    } finally {
      setLoading(false);
    }
  };

  const handleSetupFee = async (plan: CatalogPlan) => {
    setSetupLoading(plan.key);
    try {
      const res = await fetch(`${apiUrl()}/api/billing/setup-fee-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          planKey: plan.key,
          currency: "USD",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Setup fee request failed");
      setError("");
    } catch (err: any) {
      setError(err?.message || "Setup fee request failed");
    } finally {
      setSetupLoading(null);
    }
  };

  if (!catalog || !summary) {
    return (
      <div className="p-8 max-w-[1200px] mx-auto">
        <SectionHeader title="Billing & plans" subtitle="Loading current plan and catalog..." />
        {error ? (
          <Card>
            <p className="text-[13px] text-danger mb-3">{error}</p>
            <Button size="sm" variant="surface" icon={<RefreshCw size={14} />} onClick={() => setRetry(value => value + 1)}>Retry</Button>
          </Card>
        ) : <Card><div className="py-12 text-center text-text-muted text-sm">Loading billing...</div></Card>}
      </div>
    );
  }

  const allPlans = [...catalog.plans, ...catalog.legacyPlans];
  const currentPlan = allPlans.find(plan => plan.key === currentPlanKey);
  const displayPlans = catalog.plans.filter(plan => plan.deployment !== "Private AI");
  const privatePlans = catalog.plans.filter(plan => plan.deployment === "Private AI");

  return (
    <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="p-8 max-w-[1200px] mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <SectionHeader title="Billing & plans" subtitle="Current plan, usage and deployment options." />
      </div>

      {error && (
        <Card className="mb-6 border-danger/30">
          <p className="text-[13px] text-danger">{error}</p>
        </Card>
      )}

      <Card className="mb-8 bg-brand/5 border-brand/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand/15 flex items-center justify-center">
              <Sparkles size={18} className="text-brand" />
            </div>
            <div>
              <div className="text-[13px] font-black text-text-primary">
                Current plan: <span className="text-brand">{currentPlan?.name || currentPlanKey}</span>
                {currentPlan?.legacy && <Badge variant="default" size="xs" className="ml-2">Legacy</Badge>}
              </div>
              <div className="text-[11px] text-text-muted mt-1">
                {currentPlan?.deployment || "Legacy"} · {currentSubscription?.status || "active"}
                {currentSubscription?.currentPeriodEnd ? ` · renews ${formatDate(currentSubscription.currentPeriodEnd)}` : ""}
              </div>
            </div>
          </div>
          <div className="text-right text-[12px] text-text-muted">
            <div>{summary.usage.replies.used} / {summary.usage.replies.limit ?? "No cap"} AI replies</div>
            <div>{summary.channels.used} / {summary.channels.limit ?? "No cap"} channels</div>
            <div>AI provider: {summary.aiProvider === "local" ? "Local" : "OpenAI cloud"}</div>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex rounded-xl border border-border-faint p-1">
          {(["monthly", "annual"] as Interval[]).map(value =>
            <button key={value} type="button" onClick={() => setInterval(value)} className={`px-3 py-2 rounded-lg text-[12px] font-semibold ${interval === value ? "bg-brand text-white" : "text-text-second"}`}>{value === "monthly" ? "Monthly" : "Annual"}</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {displayPlans.map(plan => {
          const active = plan.key === currentPlanKey;
          const setup = "Setup: Invoiced separately";
          return (
            <Card key={plan.key} className={active ? "border-brand bg-brand/5" : ""}>
              <div className="flex items-center justify-between mb-3">
                <Badge variant={plan.deployment === "Cloud" ? "brand" : "default"} size="xs">{plan.deployment}</Badge>
                <span className="text-[10px] uppercase tracking-wide text-text-muted">{plan.status}</span>
              </div>
              <h3 className="text-[16px] font-black text-text-primary">{plan.name}</h3>
              <div className="text-[24px] font-black text-text-primary mt-2">{formatPlanPrice(plan, interval)}</div>
              <p className="text-[11px] text-text-muted mt-1">{setup}</p>
              <p className="text-[12px] text-text-second mt-4">{plan.bestFor}</p>
              <div className="mt-5 space-y-2">
                {Object.entries(plan.entitlements).slice(0, 7).map(([key, value]) =>
                  <div key={key} className="text-[12px] text-text-muted">
                    <strong className="text-text-primary">{key.replace(/([A-Z])/g, " $1")}: </strong>
                    {value == null ? "Not metered" : String(value)}
                  </div>
                )}
              </div>
              <div className="mt-6">
                {active ? (
                  <Badge variant="success" size="sm" className="w-full justify-center py-2">Current plan</Badge>
                ) : plan.deployment === "Edge" || plan.deployment === "Private AI" ? (
                  <Button variant="surface" size="sm" className="w-full" onClick={() => navigate(`/contact?type=${plan.deployment === "Edge" ? "edge_pilot" : "private_consultation"}`)}>
                    {plan.cta}
                  </Button>
                ) : (
                  <Button variant="brand" size="sm" className="w-full" onClick={() => handleCheckout(plan.key)} disabled={loading}>
                    {loading ? "Redirecting..." : plan.cta}
                  </Button>
                )}
                {!active && plan.setupPkr && (
                  <Button
                    variant="surface"
                    size="sm"
                    className="w-full mt-2"
                    onClick={() => handleSetupFee(plan)}
                    disabled={setupLoading === plan.key}
                  >
                    {setupLoading === plan.key ? "Recording..." : "Request setup invoice"}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <div className="mt-8">
        <h2 className="text-[16px] font-bold text-text-primary mb-4">Private AI</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {privatePlans.map(plan => (
            <Card key={plan.key}>
              <Badge variant="default" size="xs">{plan.status}</Badge>
              <h3 className="text-[16px] font-black text-text-primary mt-3">{plan.name}</h3>
              <div className="text-[20px] font-black text-text-primary mt-2">{formatPlanPrice(plan, interval)}</div>
              <p className="text-[12px] text-text-second mt-3">{plan.bestFor}</p>
              <Button variant="surface" size="sm" className="w-full mt-5" onClick={() => navigate("/contact?type=private_consultation")}>
                {plan.cta}
              </Button>
            </Card>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-[16px] font-bold text-text-primary mb-4">Legacy plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {catalog.legacyPlans.map(plan => (
            <Card key={plan.key} className={plan.key === currentPlanKey ? "border-brand" : ""}>
              <Badge variant="default" size="xs">Legacy</Badge>
              <h3 className="text-[14px] font-bold text-text-primary mt-3">{plan.name}</h3>
              <p className="text-[12px] text-text-muted mt-2">
                {plan.entitlements.repliesPerMonth == null
                  ? "No monthly reply cap"
                  : `${Number(plan.entitlements.repliesPerMonth).toLocaleString("en-US")} replies / month`}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </motion.div>
  );
};
