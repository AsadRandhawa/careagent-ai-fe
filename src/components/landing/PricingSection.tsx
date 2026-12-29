import * as React from "react";
import { PRICING_PLANS, estimateMonthlyCost } from "../../pricing";

export const PricingSection = ({ onOpenAuth }: { onOpenAuth: (mode: "login" | "signup", plan?: string) => void }) => {
  const [conversations, setConversations] = React.useState(500);
  const [repliesPerConvo, setRepliesPerConvo] = React.useState(3);
  const totalReplies = conversations * repliesPerConvo;

  const starter = PRICING_PLANS[0];
  const growth = PRICING_PLANS[1];
  const managed = PRICING_PLANS[2];

  const estimatedGrowth = estimateMonthlyCost(growth, totalReplies);

  return (
    <section id="pricing" className="max-w-[1220px] w-[88%] mx-auto py-16 md:py-24 space-y-8">
      <div className="space-y-2 max-w-[680px]">
        <h2 className="font-bold tracking-[-0.03em] leading-[1.12]" style={{ fontSize: "clamp(2.2rem, 3.6vw, 3.4rem)" }}>
          Your first 7 days are free
        </h2>
        <p className="text-text-second text-[1.0625rem]">
          Messaging plans are billed monthly in US dollars.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[starter, growth].map((plan) => (
          <article
            key={plan.id}
            className={`rounded-[20px] p-7 bg-surface border flex flex-col justify-between gap-6 ${
              plan.highlight ? "border-brand shadow-[0_16px_36px_rgba(37,62,112,0.08)]" : "border-border-mid"
            }`}
          >
            <div className="space-y-4">
              <h3 className="text-[20px] font-bold">{plan.name}</h3>
              <p className="text-[36px] font-bold font-mono">
                ${plan.base} <small className="text-[14px] font-sans font-normal text-text-muted">{plan.period}</small>
              </p>
              <p className="text-text-second text-[15px]">{plan.description}</p>
              <ul className="space-y-2 text-[14px] text-text-second">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <span className="text-brand font-bold">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth("signup", plan.id)}
              className={`w-full py-3 rounded-[10px] text-[14px] font-semibold ${
                plan.highlight ? "btn-brand-gradient text-white" : "bg-mist text-text-primary hover:bg-brand-chip"
              }`}
            >
              Try {plan.name} free for 7 days
            </button>
          </article>
        ))}
      </div>

      <div className="rounded-[20px] p-6 bg-mist border border-border-mid flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-[18px] font-bold">Prefer hands-on setup?</h3>
          <p className="text-[15px] text-text-second">
            Managed includes channel setup and knowledge base maintenance for ${managed.base}/month plus ${managed.rate} per AI reply.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenAuth("signup", managed.id)}
          className="px-5 py-2.5 rounded-[10px] bg-surface border border-border-mid font-semibold text-[14px] hover:border-brand transition-colors"
        >
          Try Managed free
        </button>
      </div>

      <details className="rounded-[17px] bg-surface border border-border-mid p-5">
        <summary className="font-semibold text-[15px] cursor-pointer text-text-primary">
          Estimate monthly messaging costs
        </summary>
        <div className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <label className="block text-[13px] font-semibold text-text-second">
            Customer conversations per month
            <input
              type="number"
              min={0}
              max={100000}
              value={conversations}
              onChange={(e) => setConversations(Math.max(0, Number(e.target.value)))}
              className="mt-1 w-full px-3 py-2 rounded-[10px] border border-border-mid font-mono text-[14px]"
            />
          </label>
          <label className="block text-[13px] font-semibold text-text-second">
            AI replies per conversation
            <input
              type="number"
              min={1}
              max={100}
              value={repliesPerConvo}
              onChange={(e) => setRepliesPerConvo(Math.max(1, Number(e.target.value)))}
              className="mt-1 w-full px-3 py-2 rounded-[10px] border border-border-mid font-mono text-[14px]"
            />
          </label>
          <output aria-live="polite" className="text-[15px] font-semibold text-text-primary">
            Growth estimate: <span className="font-mono text-brand">${estimatedGrowth}/mo</span> ({totalReplies.toLocaleString()} replies)
          </output>
        </div>
      </details>
    </section>
  );
};
