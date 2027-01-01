import * as React from "react";
import { motion } from "motion/react";
import {
  Check,
  Cpu,
  MessageSquare,
  Plug,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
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
  (import.meta.env.VITE_API_URL || "https://careagent-ai-be-production.up.railway.app").replace(
    /\/+$/,
    ""
  );

const formatDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(value))
    : "—";

const formatEntitlementLabel = (key: string) =>
  key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();

const formatEntitlementValue = (value: unknown) => {
  if (value === null || value === undefined) return "Not metered";
  if (typeof value === "boolean") return value ? "Included" : "Not included";
  if (typeof value === "number") return value.toLocaleString("en-US");
  return String(value);
};

const usagePercent = (used: number, limit: number | null) => {
  if (!limit || limit <= 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
};

export const Billing = () => {
  const { token } = useAppStore();
  const navigate = useNavigate();
  const [catalog, setCatalog] = React.useState<PlanCatalog | null>(null);
  const [summary, setSummary] = React.useState<BillingSummary | null>(null);
  const [error, setError] = React.useState("");
  const [retry, setRetry] = React.useState(0);
  const [checkoutLoading, setCheckoutLoading] = React.useState<string | null>(null);
  const [setupLoading, setSetupLoading] = React.useState<string | null>(null);
  const [interval, setInterval] = React.useState<Interval>("monthly");
  const [deploymentFilter, setDeploymentFilter] = React.useState<string>("all");

  React.useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setError("");
    Promise.all([
      fetchPlanCatalog(controller.signal),
      fetch(`${apiUrl()}/api/billing/summary`, {
        signal: controller.signal,
        headers: { Authorization: `Bearer ${token}` },
      }).then(async (res) => {
        if (!res.ok) throw new Error("Failed to load billing summary");
        return res.json();
      }),
    ])
      .then(([nextCatalog, nextSummary]) => {
        setCatalog(nextCatalog);
        setSummary(nextSummary);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setError("Unable to load current billing data.");
      });
    return () => controller.abort();
  }, [token, retry]);

  const currentSubscription = summary?.subscriptions?.[0];
  const currentPlanKey = currentSubscription?.planKey || "startup";

  const handleCheckout = async (planKey: string) => {
    setCheckoutLoading(planKey);
    try {
      if (!token) throw new Error("Please sign in again before checking out.");
      await openPaddleCheckout(token, planKey, interval);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout unavailable");
    } finally {
      setCheckoutLoading(null);
    }
  };

  const handleSetupFee = async (plan: CatalogPlan) => {
    setSetupLoading(plan.key);
    try {
      const res = await fetch(`${apiUrl()}/api/billing/setup-fee-request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ planKey: plan.key, currency: "PKR" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Setup fee request failed");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup fee request failed");
    } finally {
      setSetupLoading(null);
    }
  };

  if (!catalog || !summary) {
    return (
      <div className="p-4 sm:p-8 max-w-[1280px] mx-auto">
        <SectionHeader title="Billing & plans" subtitle="Loading current plan and catalog..." />
        {error ? (
          <Card>
            <p className="text-[13px] text-danger mb-3">{error}</p>
            <Button
              size="sm"
              variant="surface"
              icon={<RefreshCw size={14} />}
              onClick={() => setRetry((value) => value + 1)}
            >
              Retry
            </Button>
          </Card>
        ) : (
          <Card>
            <div className="py-14 text-center text-text-muted text-sm">Loading billing...</div>
          </Card>
        )}
      </div>
    );
  }

  const allPlans = [...catalog.plans, ...catalog.legacyPlans];
  const currentPlan = allPlans.find((plan) => plan.key === currentPlanKey);
  const nonPrivatePlans = catalog.plans.filter((plan) => plan.deployment !== "Private AI");
  const privatePlans = catalog.plans.filter((plan) => plan.deployment === "Private AI");
  const deployments = Array.from(new Set(nonPrivatePlans.map((p) => p.deployment)));

  const filteredPlans =
    deploymentFilter === "all"
      ? nonPrivatePlans
      : nonPrivatePlans.filter((p) => p.deployment === deploymentFilter);

  const replyPct = usagePercent(summary.usage.replies.used, summary.usage.replies.limit);
  const channelPct = usagePercent(summary.channels.used, summary.channels.limit);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-8 max-w-[1280px] mx-auto space-y-8"
    >
      <SectionHeader
        title="Billing & plans"
        subtitle="Manage your subscription, usage limits, and AI deployment options."
      />

      {error && (
        <div className="rounded-2xl border border-danger/30 bg-danger-faint px-4 py-3 text-[13px] text-danger">
          {error}
        </div>
      )}

      {/* Current Plan & Usage Overview */}
      <div className="rounded-3xl border border-brand/20 bg-gradient-to-br from-brand/10 via-surface to-surface p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-brand text-white flex items-center justify-center shadow-md shadow-brand/20 shrink-0">
              <Sparkles size={20} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] font-black text-text-primary">
                  {currentPlan?.name || currentPlanKey}
                </h2>
                <Badge variant="success" size="xs">
                  {currentSubscription?.status || "active"}
                </Badge>
                {currentPlan?.legacy && (
                  <Badge variant="default" size="xs">
                    Legacy
                  </Badge>
                )}
              </div>
              <p className="text-[12px] text-text-muted mt-1">
                {currentPlan?.deployment || "Legacy"} deployment
                {currentSubscription?.currentPeriodEnd
                  ? ` · Renews ${formatDate(currentSubscription.currentPeriodEnd)}`
                  : ""}
              </p>
              <div className="inline-flex items-center gap-1.5 mt-3 rounded-full bg-surface border border-border-faint px-3 py-1 text-[11px] font-semibold text-text-second">
                <Cpu size={12} className="text-brand" />
                Active AI: {summary.aiProvider === "local" ? "Local AI" : "OpenAI Cloud"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:w-[440px]">
            <div className="rounded-2xl bg-surface border border-border-faint p-4">
              <div className="flex items-center justify-between text-[11px] font-semibold text-text-muted mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare size={12} /> AI Replies
                </span>
                <span className="text-text-primary">
                  {summary.usage.replies.used.toLocaleString("en-US")} /{" "}
                  {summary.usage.replies.limit != null
                    ? summary.usage.replies.limit.toLocaleString("en-US")
                    : "Unlimited"}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-mist overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-500"
                  style={{ width: `${summary.usage.replies.limit ? replyPct : 12}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-surface border border-border-faint p-4">
              <div className="flex items-center justify-between text-[11px] font-semibold text-text-muted mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Plug size={12} /> Channels
                </span>
                <span className="text-text-primary">
                  {summary.channels.used} / {summary.channels.limit ?? "Unlimited"}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-mist overflow-hidden">
                <div
                  className="h-full rounded-full bg-success transition-all duration-500"
                  style={{ width: `${summary.channels.limit ? channelPct : 15}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls: Billing Interval + Deployment Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-border-mid bg-surface p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setDeploymentFilter("all")}
            className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold transition-all ${
              deploymentFilter === "all"
                ? "bg-brand text-white shadow-sm"
                : "text-text-second hover:text-text-primary hover:bg-mist"
            }`}
          >
            All plans
          </button>
          {deployments.map((dep) => (
            <button
              key={dep}
              type="button"
              onClick={() => setDeploymentFilter(dep)}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold transition-all ${
                deploymentFilter === dep
                  ? "bg-brand text-white shadow-sm"
                  : "text-text-second hover:text-text-primary hover:bg-mist"
              }`}
            >
              {dep}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 rounded-2xl border border-border-mid bg-surface p-1.5 shadow-sm">
          {(["monthly", "annual"] as Interval[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setInterval(value)}
              className={`px-4 py-1.5 rounded-xl text-[12px] font-semibold transition-all ${
                interval === value
                  ? "bg-brand text-white shadow-sm"
                  : "text-text-second hover:text-text-primary hover:bg-mist"
              }`}
            >
              {value === "monthly" ? "Monthly" : "Annual"}
            </button>
          ))}
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredPlans.map((plan) => {
          const active = plan.key === currentPlanKey;
          const isPopular = plan.key.includes("plus") || plan.key.includes("growth");
          const setup = plan.setupPkr
            ? plan.deployment === "Edge"
              ? "One-time setup fee charged at checkout"
              : `Setup: PKR ${plan.setupPkr.toLocaleString("en-US")} (invoiced separately)`
            : "No setup fee";

          return (
            <div
              key={plan.key}
              className={`relative flex flex-col rounded-3xl border bg-surface p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${
                active
                  ? "border-brand ring-2 ring-brand/15 shadow-md"
                  : isPopular
                  ? "border-brand/40 shadow-sm"
                  : "border-border-faint"
              }`}
            >
              {(active || isPopular) && (
                <div className="absolute -top-3 left-6">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm ${
                      active ? "bg-success" : "bg-brand"
                    }`}
                  >
                    {active ? (
                      <>
                        <Check size={10} /> Current plan
                      </>
                    ) : (
                      <>
                        <Zap size={10} /> Most popular
                      </>
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between mb-4">
                <Badge variant="default" size="xs">
                  {plan.deployment}
                </Badge>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  {plan.status}
                </span>
              </div>

              <h3 className="text-[19px] font-black text-text-primary">{plan.name}</h3>
              <p className="text-[12px] text-text-second mt-1.5 min-h-[34px]">{plan.bestFor}</p>

              <div className="mt-5 pb-5 border-b border-border-faint">
                <div className="text-[30px] font-black tracking-tight text-text-primary">
                  {formatPlanPrice(plan, interval)}
                </div>
                <p className="text-[11px] text-text-muted mt-1">{setup}</p>
              </div>

              <ul className="mt-5 space-y-2.5 flex-1">
                {Object.entries(plan.entitlements)
                  .slice(0, 7)
                  .map(([key, value]) => (
                    <li
                      key={key}
                      className="flex items-start gap-2.5 text-[12px] text-text-second"
                    >
                      <span className="mt-0.5 w-4 h-4 rounded-full bg-success/10 text-success flex items-center justify-center shrink-0">
                        <Check size={10} strokeWidth={3} />
                      </span>
                      <span>
                        <strong className="text-text-primary font-semibold">
                          {formatEntitlementLabel(key)}:
                        </strong>{" "}
                        {formatEntitlementValue(value)}
                      </span>
                    </li>
                  ))}
              </ul>

              <div className="mt-6 pt-2 space-y-2">
                {active ? (
                  <div className="w-full rounded-xl bg-success/10 border border-success/20 py-2.5 text-center text-[12px] font-bold text-success">
                    Active subscription
                  </div>
                ) : (
                  <Button
                    variant="brand"
                    size="sm"
                    className="w-full"
                    onClick={() => handleCheckout(plan.key)}
                    disabled={checkoutLoading !== null}
                  >
                    {checkoutLoading === plan.key ? "Opening checkout..." : "Continue to checkout"}
                  </Button>
                )}
                {!active && plan.setupPkr && plan.deployment !== "Edge" && (
                  <Button
                    variant="surface"
                    size="sm"
                    className="w-full"
                    onClick={() => handleSetupFee(plan)}
                    disabled={setupLoading === plan.key}
                  >
                    {setupLoading === plan.key ? "Recording..." : "Request setup invoice"}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Private AI Section */}
      {privatePlans.length > 0 && (
        <section className="rounded-3xl border border-border-mid bg-gradient-to-br from-navy/[0.03] via-surface to-brand/[0.04] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand mb-1">
                <ShieldCheck size={13} /> Enterprise & Self-Hosted
              </div>
              <h2 className="text-[20px] font-black text-text-primary">Private AI</h2>
            </div>
            <p className="text-[12px] text-text-muted max-w-md">
              Dedicated infrastructure and full data privacy for organizations running custom local
              models.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {privatePlans.map((plan) => (
              <div
                key={plan.key}
                className="flex flex-col rounded-2xl border border-border-faint bg-surface p-5 hover:shadow-md transition-all"
              >
                <Badge variant="default" size="xs" className="self-start">
                  {plan.status}
                </Badge>
                <h3 className="text-[16px] font-black text-text-primary mt-3">{plan.name}</h3>
                <div className="text-[22px] font-black text-text-primary mt-2">
                  {formatPlanPrice(plan, interval)}
                </div>
                <p className="text-[12px] text-text-second mt-2.5 flex-1">{plan.bestFor}</p>
                <Button
                  variant="surface"
                  size="sm"
                  className="w-full mt-5"
                  onClick={() => navigate("/contact?type=private_consultation")}
                >
                  {plan.cta}
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Legacy Plans */}
      {catalog.legacyPlans.length > 0 && (
        <section>
          <h2 className="text-[13px] font-bold uppercase tracking-wider text-text-muted mb-3">
            Legacy plans
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {catalog.legacyPlans.map((plan) => (
              <div
                key={plan.key}
                className={`rounded-2xl border bg-surface/70 p-4 ${
                  plan.key === currentPlanKey ? "border-brand" : "border-border-faint"
                }`}
              >
                <Badge variant="default" size="xs">
                  Legacy
                </Badge>
                <h3 className="text-[14px] font-bold text-text-primary mt-2.5">{plan.name}</h3>
                <p className="text-[12px] text-text-muted mt-1">
                  {plan.entitlements.repliesPerMonth == null
                    ? "No monthly reply cap"
                    : `${Number(plan.entitlements.repliesPerMonth).toLocaleString("en-US")} replies / month`}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
};
