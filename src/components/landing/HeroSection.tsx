import * as React from "react";
import { motion } from "motion/react";

const EXAMPLES = [
  {
    label: "Florist",
    ask: "Do you have pink peonies for delivery today?",
    reply: "Yes, we have fresh pink peonies in stock. Order before 2 PM for same-day delivery.",
  },
  {
    label: "Café",
    ask: "Can you do breakfast for 12 on Friday?",
    reply: "Yes, our breakfast boxes serve six. What time would you like to collect them?",
  },
  {
    label: "Barbershop",
    ask: "Do you have any slots open after 5 PM today?",
    reply: "We have 5:30 PM and 6:15 PM available with Usman. Shall I book one for you?",
  },
];

export const HeroSection = ({ onOpenAuth }: { onOpenAuth: (mode: "login" | "signup") => void }) => {
  const [activeIdx, setActiveIdx] = React.useState(1);
  const current = EXAMPLES[activeIdx];

  return (
    <section id="top" aria-labelledby="hero-heading" className="max-w-[1220px] w-[88%] mx-auto py-14 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.2, 0.8, 0.25, 1] }}
        className="lg:col-span-6 space-y-5"
      >
        <h1
          id="hero-heading"
          className="font-bold tracking-[-0.035em] leading-[1.02] text-text-primary"
          style={{ fontSize: "clamp(3.1rem, 5.8vw, 5.2rem)" }}
        >
          Turn local<br />searches into<br /><em className="not-italic text-brand">customers.</em>
        </h1>
        <p className="text-text-second text-[1.0625rem] leading-[1.58] max-w-[46ch]">
          Help customers find you on Google and ChatGPT. CareAgent replies to reviews and turns WhatsApp and Facebook inquiries into leads.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onOpenAuth("signup")}
            className="btn-brand-gradient text-white px-6 py-3.5 rounded-[10px] text-[15px] font-semibold"
          >
            Try free for 7 days
          </button>
          <a
            href="#demo"
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-[10px] border border-border-mid bg-surface text-text-primary font-semibold text-[15px] hover:bg-mist transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
              <path d="M10 7.5 17 12l-7 4.5Z" fill="currentColor" />
            </svg>
            Try the demo
          </a>
        </div>
        <p className="text-[13px] text-text-muted">Starter is $49/month after your trial.</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.95, ease: [0.24, 0.8, 0.3, 1] }}
        className="lg:col-span-6 space-y-4"
        aria-label="Examples by business type"
      >
        <div className="relative dark-band rounded-[26px] p-6 md:p-8 text-white shadow-[0_14px_20px_rgba(16,32,68,0.14)] overflow-hidden">
          <svg className="w-14 h-14 ml-auto mb-2" viewBox="0 0 72 70" aria-hidden="true">
            <path
              d="M10 32Q6 18 7 7M31 37Q42 18 49 11M43 57Q58 53 67 54"
              fill="none"
              stroke="#ff9b3e"
              strokeWidth="8"
              strokeLinecap="round"
            />
          </svg>
          <div className="space-y-3" aria-live="polite" aria-atomic="true">
            <div className="bg-white/10 text-white px-4 py-3 text-[15px] chat-bubble-in max-w-[85%]">
              {current.ask}
            </div>
            <div className="ml-auto bg-brand text-white px-4 py-3 text-[15px] chat-bubble-out max-w-[85%] flex items-end gap-2">
              <span>{current.reply}</span>
              <svg width="18" height="14" viewBox="0 0 20 15" fill="none" aria-hidden="true" className="flex-shrink-0 mb-0.5">
                <path d="m1 8 4 4L15 2M9 10l2 2 8-10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a business example">
          {EXAMPLES.map((ex, idx) => (
            <button
              key={ex.label}
              type="button"
              aria-pressed={activeIdx === idx}
              onClick={() => setActiveIdx(idx)}
              className={`px-4 py-2 rounded-[13px] text-[14px] font-semibold border transition-colors ${
                activeIdx === idx
                  ? "bg-brand text-white border-brand"
                  : "bg-surface text-text-second border-border-mid hover:bg-mist"
              }`}
            >
              {ex.label}
            </button>
          ))}
        </div>
      </motion.div>
    </section>
  );
};
