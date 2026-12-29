export interface PricingPlan {
  id: 'starter' | 'growth' | 'managed';
  name: string;
  base: number;
  allowance: number;
  rate: number;
  period: string;
  description: string;
  features: string[];
  highlight?: boolean;
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    base: 49,
    allowance: 1500,
    rate: 0.02,
    period: '/ month',
    description: 'For businesses using one or two channels.',
    features: [
      '1,500 AI replies per month',
      'Any two messaging channels',
      'Approve replies or send automatically',
      '$0.02 per additional reply',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    base: 149,
    allowance: 6000,
    rate: 0.015,
    period: '/ month',
    description: 'For teams managing a busier inbox.',
    features: [
      '6,000 AI replies per month',
      'All four messaging channels',
      'Lead reports and escalation tracking',
      '$0.015 per additional reply',
    ],
    highlight: true,
  },
  {
    id: 'managed',
    name: 'Managed',
    base: 45,
    allowance: 0,
    rate: 0.03,
    period: '/ mo + usage',
    description: 'Managed includes channel setup and knowledge base maintenance.',
    features: [
      'Custom reply volume',
      'Channel setup & KB maintenance',
      '$0.03 per AI reply',
    ],
  },
];

export function estimateMonthlyCost(plan: PricingPlan, replies: number): number {
  const overage = Math.max(0, replies - plan.allowance);
  return Math.round((plan.base + overage * plan.rate) * 100) / 100;
}
