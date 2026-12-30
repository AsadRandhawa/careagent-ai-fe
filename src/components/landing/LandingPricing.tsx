import * as React from "react";
import {
  CatalogPlan,
  Interval,
  PlanCatalog,
  fetchPlanCatalog,
  formatPlanPrice,
} from "../../plans";

interface LandingPricingProps {
  onOpenAuth: (mode: "login" | "signup") => void;
  onContact: (type: "edge_pilot" | "private_consultation") => void;
}

const DEPLOYMENTS = ["Edge", "Cloud", "Private AI"] as const;

const entitlementLabels: Record<string, string> = {
  channels: "Channels",
  teamMembers: "Team members",
  aiAgents: "AI agents",
  repliesPerMonth: "AI replies / month",
  kbTier: "Knowledge base",
  leadCapture: "Lead capture",
  humanHandover: "Human handover",
  reportingTier: "Reporting",
  support: "Support",
  sentiment: "Sentiment",
  humanEscalation: "Human escalation",
  leadQualification: "Lead qualification",
  workflowAutomation: "Workflow automation",
  onboarding: "Onboarding",
  capacity: "Capacity",
  isolation: "Isolation",
  internallyHostedAI: "Internally hosted AI",
  independentOfCommercialLLMs: "Commercial LLM independence",
  modelCustomisation: "Model customisation",
  integration: "Integration",
  environment: "Environment",
  sla: "SLA",
};

const displayEntitlement = (value: string | number | null) => {
  if (value == null) return "Not metered";
  if (typeof value === "number") return value.toLocaleString("en-US");
  return value;
};

const planCta = (
  plan: CatalogPlan,
  onOpenAuth: LandingPricingProps["onOpenAuth"],
  onContact: LandingPricingProps["onContact"],
) => {
  if (plan.deployment === "Edge") {
    return <button type="button" className="catalog-cta" onClick={() => onContact("edge_pilot")}>{plan.cta}</button>;
  }
  if (plan.deployment === "Private AI") {
    return <button type="button" className="catalog-cta" onClick={() => onContact("private_consultation")}>{plan.cta}</button>;
  }
  return (
    <button type="button" className="catalog-cta" onClick={() => onOpenAuth("signup")}>
      {plan.cta}
    </button>
  );
};

export const LandingPricing = ({ onOpenAuth, onContact }: LandingPricingProps) => {
  const [catalog, setCatalog] = React.useState<PlanCatalog | null>(null);
  const [error, setError] = React.useState("");
  const [retry, setRetry] = React.useState(0);
  const [interval, setInterval] = React.useState<Interval>("monthly");
  const [selected, setSelected] = React.useState<Record<string, string>>({
    Edge: "edge_lite",
    Cloud: "cloud_growth",
    "Private AI": "private_shared",
  });

  React.useEffect(() => {
    setError("");
    fetchPlanCatalog()
      .then(setCatalog)
      .catch((err) => {
        if (err?.name !== "AbortError") setError("Unable to load current plans.");
      });
  }, [retry]);

  if (!catalog) {
    return (
      <div className="catalog-pricing">
        {error ? (
          <div className="catalog-error">
            <p>{error}</p>
            <button type="button" onClick={() => setRetry(value => value + 1)}>Retry</button>
          </div>
        ) : <div className="catalog-skeleton">Loading current plans...</div>}
      </div>
    );
  }

  return (
    <div className="catalog-pricing">
      <div className="catalog-heading">
        <div>
          <p className="label">Deployment options</p>
          <h2>Choose how CareAgent runs</h2>
          <p className="intro">One catalog for Edge, Cloud and Private AI.</p>
        </div>
        <div className="catalog-toggles">
          <div className="toggle-group" aria-label="Billing interval">
            {(["monthly", "annual"] as Interval[]).map(value => (
              <button key={value} type="button" aria-pressed={interval === value} onClick={() => setInterval(value)}>
                {value === "monthly" ? "Monthly" : "Annual"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="deployment-grid">
        {DEPLOYMENTS.map(deployment => {
          const plans = catalog.plans.filter(plan => plan.deployment === deployment);
          const selectedPlan = plans.find(plan => plan.key === selected[deployment]) || plans[0];
          if (!selectedPlan) return null;
          const price = formatPlanPrice(selectedPlan, interval);
          const setup = "Invoiced separately";
          return (
            <article key={deployment} className={deployment === "Cloud" ? "deployment-card recommended" : "deployment-card"}>
              {deployment === "Cloud" && <span className="status-badge recommended-badge">Recommended</span>}
              <span className="status-badge">{selectedPlan.status}</span>
              <h3>{deployment}</h3>
              <p className="best-for">{selectedPlan.bestFor}</p>
              <div className="package-select">
                <label htmlFor={`package-${deployment}`}>Package</label>
                <select
                  id={`package-${deployment}`}
                  value={selectedPlan.key}
                  onChange={event => setSelected(value => ({ ...value, [deployment]: event.target.value }))}
                >
                  {plans.map(plan => <option key={plan.key} value={plan.key}>{plan.name}</option>)}
                </select>
              </div>
              <div className="catalog-price">
                <strong>{price}</strong>
                <span>{interval === "monthly" ? "/ month" : "/ year"}</span>
              </div>
              {selectedPlan.priceFrom && <p className="catalog-from">From</p>}
              {selectedPlan.pricePlus && <p className="catalog-from">Starting at</p>}
              <dl className="catalog-facts">
                <div><dt>AI processing</dt><dd>{selectedPlan.aiProcessing}</dd></div>
                <div><dt>Setup</dt><dd>{setup}</dd></div>
                {selectedPlan.minimumContract && <div><dt>Minimum contract</dt><dd>{selectedPlan.minimumContract}</dd></div>}
              </dl>
              <ul className="catalog-entitlements">
                {Object.entries(selectedPlan.entitlements).map(([key, value]) =>
                  entitlementLabels[key] ? (
                    <li key={key}><strong>{entitlementLabels[key]}:</strong> {displayEntitlement(value as string | number | null)}</li>
                  ) : null
                )}
              </ul>
              {planCta(selectedPlan, onOpenAuth, onContact)}
            </article>
          );
        })}
      </div>

      <div className="catalog-copy">
        <section>
          <h3>Cloud</h3>
          <p>{catalog.deploymentText.cloud}</p>
        </section>
        <section>
          <h3>Edge</h3>
          <p>{catalog.deploymentText.edge}</p>
          <ul>{catalog.deploymentText.edgeLimits.map(limit => <li key={limit}>{limit}</li>)}</ul>
        </section>
        <section>
          <h3>Private AI</h3>
          <p>{catalog.deploymentText.private}</p>
        </section>
      </div>
      <p className="catalog-billing-note">{catalog.deploymentText.billing}</p>
    </div>
  );
};
