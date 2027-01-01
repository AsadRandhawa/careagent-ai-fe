export type Interval = "monthly" | "annual";

export interface CatalogPlan {
  key: string;
  name: string;
  deployment: "Edge" | "Cloud" | "Private AI" | "Legacy";
  status: string;
  cta: string;
  bestFor?: string;
  aiProcessing?: string;
  setup?: string;
  setupPkr?: number;
  minimumContract?: string;
  priceFrom?: boolean;
  pricePlus?: boolean;
  benchmarkingRequired?: boolean;
  legacy?: boolean;
  prices?: {
    pkr?: { monthly: number | null; annual: number | null };
    usd?: { monthly: number | null; annual: number | null };
  };
  entitlements: Record<string, string | number | null>;
}

export interface CatalogAddOn {
  key: string;
  name: string;
  pricePkr: number;
  interval?: string;
  from?: boolean;
}

export interface PlanCatalog {
  deployments: string[];
  plans: CatalogPlan[];
  legacyPlans: CatalogPlan[];
  addOns: CatalogAddOn[];
  deploymentText: {
    cloud: string;
    edge: string;
    edgeLimits: string[];
    private: string;
    billing: string;
  };
  trialConfigured: boolean;
}

const FALLBACK_PLAN_CATALOG: PlanCatalog = {
  deployments: ["Edge", "Cloud", "Private AI"],
  plans: [
    {
      key: "edge_lite",
      name: "Lite",
      deployment: "Edge",
      status: "Pilot",
      cta: "Join Edge pilot",
      bestFor: "Small teams starting with customer-care automation.",
      aiProcessing: "OpenAI or Local AI (selected in AI Models)",
      setup: "Free self-service",
      benchmarkingRequired: true,
      prices: { usd: { monthly: 19, annual: 190 } },
      entitlements: {
        channels: 1,
        teamMembers: 1,
        aiAgents: 1,
        repliesPerMonth: null,
        kbTier: "Basic",
        leadCapture: "Basic",
        humanHandover: "Yes",
        reportingTier: "Basic",
        support: "Email",
      },
    },
    {
      key: "edge_plus",
      name: "Plus",
      deployment: "Edge",
      status: "Pilot",
      cta: "Join Edge pilot",
      bestFor: "Growing teams using two customer channels.",
      aiProcessing: "OpenAI or Local AI (selected in AI Models)",
      setup: "Invoiced separately",
      benchmarkingRequired: true,
      prices: { usd: { monthly: 29, annual: 290 } },
      entitlements: {
        channels: 2,
        teamMembers: 2,
        aiAgents: 2,
        repliesPerMonth: null,
        kbTier: "Standard",
        leadCapture: "Yes",
        humanHandover: "Yes",
        reportingTier: "Standard",
        support: "Standard",
      },
    },
    {
      key: "edge_pro",
      name: "Pro",
      deployment: "Edge",
      status: "Pilot",
      cta: "Join Edge pilot",
      bestFor: "Multi-channel teams needing more capacity.",
      aiProcessing: "OpenAI or Local AI (selected in AI Models)",
      setup: "Invoiced separately",
      benchmarkingRequired: true,
      prices: { usd: { monthly: 49, annual: 490 } },
      entitlements: {
        channels: 3,
        teamMembers: 5,
        aiAgents: 3,
        repliesPerMonth: null,
        kbTier: "Enhanced",
        leadCapture: "Yes",
        humanHandover: "Yes",
        reportingTier: "Advanced",
        support: "Priority",
      },
    },
    {
      key: "cloud_starter",
      name: "Starter",
      deployment: "Cloud",
      status: "Available",
      cta: "Subscribe",
      bestFor: "Small businesses starting with customer-care automation.",
      aiProcessing: "Commercial cloud",
      setup: "Invoiced separately",
      prices: { usd: { monthly: 49, annual: 490 } },
      entitlements: {
        channels: 2,
        teamMembers: 2,
        aiAgents: 1,
        repliesPerMonth: 3000,
        kbTier: "Standard",
        sentiment: "Basic",
        humanEscalation: "Yes",
        leadQualification: "Basic",
        workflowAutomation: "Limited",
        reportingTier: "Basic",
        onboarding: "Self-service",
      },
    },
    {
      key: "cloud_growth",
      name: "Growth",
      deployment: "Cloud",
      status: "Available",
      cta: "Subscribe",
      bestFor: "Teams with higher volume and multiple agents.",
      aiProcessing: "Commercial cloud",
      setup: "Invoiced separately",
      prices: { usd: { monthly: 99, annual: 990 } },
      entitlements: {
        channels: 4,
        teamMembers: 5,
        aiAgents: 3,
        repliesPerMonth: 12000,
        kbTier: "Advanced",
        sentiment: "Yes",
        humanEscalation: "Yes",
        leadQualification: "Advanced",
        workflowAutomation: "Standard",
        reportingTier: "Advanced",
        onboarding: "Assisted",
      },
    },
    {
      key: "cloud_business",
      name: "Business",
      deployment: "Cloud",
      status: "Available",
      cta: "Subscribe",
      bestFor: "Large teams needing custom reporting and scale.",
      aiProcessing: "Commercial cloud",
      setup: "Invoiced separately",
      prices: { usd: { monthly: 249, annual: 2490 } },
      entitlements: {
        channels: 5,
        teamMembers: 15,
        aiAgents: 10,
        repliesPerMonth: 30000,
        kbTier: "Advanced",
        sentiment: "Yes",
        humanEscalation: "Yes",
        leadQualification: "Advanced",
        workflowAutomation: "Advanced",
        reportingTier: "Custom reporting",
        onboarding: "Dedicated",
      },
    },
    {
      key: "private_shared",
      name: "Shared",
      deployment: "Private AI",
      status: "Proposed",
      cta: "Request consultation",
      bestFor: "Organisations wanting private hosted AI capacity.",
      aiProcessing: "Private GPU",
      setup: "Invoiced separately",
      minimumContract: "12 months",
      priceFrom: true,
      prices: { usd: { monthly: 799, annual: 9588 } },
      entitlements: {
        capacity: "Shared capacity",
        isolation: "Logical isolation",
        internallyHostedAI: "Yes",
        independentOfCommercialLLMs: "Intended",
        modelCustomisation: "Limited",
        integration: "Standard",
        support: "Priority",
      },
    },
    {
      key: "private_enterprise",
      name: "Enterprise",
      deployment: "Private AI",
      status: "Proposed",
      cta: "Request consultation",
      bestFor: "Organisations needing reserved private capacity.",
      aiProcessing: "Private GPU",
      setup: "Invoiced separately",
      minimumContract: "12 months",
      priceFrom: true,
      prices: { usd: { monthly: 1499, annual: 17988 } },
      entitlements: {
        capacity: "Reserved capacity",
        isolation: "Enhanced isolation",
        modelCustomisation: "Advanced",
        integration: "Custom",
        support: "Dedicated",
      },
    },
    {
      key: "private_dedicated",
      name: "Dedicated",
      deployment: "Private AI",
      status: "Proposed",
      cta: "Request consultation",
      bestFor: "Organisations needing a dedicated private environment.",
      aiProcessing: "Private GPU",
      setup: "Invoiced separately",
      minimumContract: "24 months",
      priceFrom: true,
      pricePlus: true,
      prices: { usd: { monthly: 2999, annual: 35988 } },
      entitlements: {
        capacity: "Dedicated capacity",
        environment: "Dedicated",
        modelCustomisation: "Custom",
        integration: "Enterprise",
        sla: "Contractual SLA",
        support: "Dedicated",
      },
    },
  ],
  legacyPlans: [],
  addOns: [],
  deploymentText: {
    cloud: "Uses commercial cloud APIs for advanced conversational intelligence.",
    edge: "Runs on a compatible customer device with local AI processing.",
    edgeLimits: [
      "The customer's computer must remain operational.",
      "Performance depends on the customer's hardware.",
      "AI capabilities are limited compared with advanced commercial models.",
    ],
    private: "Private GPU infrastructure for organisations requiring private hosted AI capacity.",
    billing: "Platform subscriptions are paid through the selected checkout. Extra AI consumption, messaging provider charges and applicable taxes are billed separately.",
  },
  trialConfigured: false,
};

const apiUrl = () =>
  (import.meta.env.VITE_API_URL || "https://careagent-ai-be-production.up.railway.app").replace(/\/+$/, "");

export async function fetchPlanCatalog(signal?: AbortSignal): Promise<PlanCatalog> {
  try {
    const res = await fetch(`${apiUrl()}/api/plans`, { signal, cache: "no-store" });
    if (!res.ok) throw new Error(`Plan catalog request failed (${res.status})`);
    return res.json();
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    console.warn("Using fallback plan catalog because the live catalog is unavailable.", error);
    return FALLBACK_PLAN_CATALOG;
  }
}

export function getPlanPrice(plan: CatalogPlan, interval: Interval) {
  return plan.prices?.usd?.[interval] ?? null;
}

export function formatPlanPrice(plan: CatalogPlan, interval: Interval) {
  const price = getPlanPrice(plan, interval);
  if (price == null) return interval === "annual" ? "Annual unavailable" : "Consult";
  return `$${price.toLocaleString("en-US")}`;
}

export function recommendCloudPlan(catalog: PlanCatalog, conversations: number, repliesPerConversation: number) {
  const totalReplies = Math.max(0, conversations) * Math.max(0, repliesPerConversation);
  const cloudPlans = catalog.plans
    .filter(plan => plan.deployment === "Cloud")
    .sort((a, b) => Number(a.entitlements.repliesPerMonth || 0) - Number(b.entitlements.repliesPerMonth || 0));
  const recommended = cloudPlans.find(plan =>
    Number(plan.entitlements.repliesPerMonth || 0) >= totalReplies
  ) || cloudPlans[cloudPlans.length - 1];
  const allowance = Number(recommended?.entitlements.repliesPerMonth || 0);
  return {
    plan: recommended,
    totalReplies,
    excess: Math.max(0, totalReplies - allowance),
  };
}

export function cheapestAddOnPacks(catalog: PlanCatalog, excess: number) {
  if (excess <= 0) return { costPkr: 0, packs: [] as Array<{ name: string; quantity: number }> };
  const packOptions = catalog.addOns
    .filter(addOn => /^reply_\d+$/.test(addOn.key))
    .map(addOn => ({
      replies: Number(addOn.key.replace("reply_", "")),
      costPkr: addOn.pricePkr,
      name: addOn.name,
    }))
    .sort((a, b) => a.replies - b.replies);

  const best = new Map<number, { costPkr: number; packs: Array<{ name: string; quantity: number }> }>();
  best.set(0, { costPkr: 0, packs: [] });
  for (let replies = 1; replies <= excess; replies += 1) {
    let candidate: { costPkr: number; packs: Array<{ name: string; quantity: number }> } | null = null;
    for (const option of packOptions) {
      if (replies < option.replies) continue;
      const previous = best.get(replies - option.replies);
      if (!previous) continue;
      const next = {
        costPkr: previous.costPkr + option.costPkr,
        packs: [...previous.packs, { name: option.name, quantity: 1 }],
      };
      if (!candidate || next.costPkr < candidate.costPkr) candidate = next;
    }
    if (candidate) best.set(replies, candidate);
  }

  let result = best.get(excess);
  if (!result) {
    const largest = packOptions[packOptions.length - 1];
    const quantity = Math.ceil(excess / largest.replies);
    result = {
      costPkr: quantity * largest.costPkr,
      packs: [{ name: largest.name, quantity }],
    };
  }
  return result;
}
