import * as React from "react";

const DEMO_BUSINESSES = [
  {
    name: "Bloom & Stem",
    chat: { ask: "Do you have pink peonies for delivery today?", answer: "Yes, we have fresh pink peonies in stock. Order before 2 PM for same-day delivery." },
    messenger: { ask: "Can I add a handwritten note to my order?", answer: "Yes, include your note at checkout and we will write it on a card." },
  },
  {
    name: "Harbour Coffee",
    chat: { ask: "Can I order breakfast for 12 people for Friday morning?", answer: "Two breakfast boxes will serve 12. Order by 3 pm Thursday for Friday pickup. What time would you like them ready?" },
    messenger: { ask: "Do you have oat milk options?", answer: "Yes, oat and almond milk are available for all espresso drinks." },
  },
  {
    name: "Crown Barbers",
    chat: { ask: "Do you have any slots open after 5 PM today?", answer: "We have 5:30 PM and 6:15 PM available. Shall I book one for you?" },
    messenger: { ask: "How much is a haircut and beard trim?", answer: "A haircut and beard trim is $45 and takes 45 minutes." },
  },
];

export const InteractiveDemo = ({ onOpenAuth }: { onOpenAuth: (mode: "login" | "signup") => void }) => {
  const [businessIdx, setBusinessIdx] = React.useState(1);
  const [mode, setMode] = React.useState<"chat" | "messenger">("chat");
  const [handedOff, setHandedOff] = React.useState(false);

  const biz = DEMO_BUSINESSES[businessIdx];
  const scene = mode === "chat" ? biz.chat : biz.messenger;

  return (
    <section id="demo" className="bg-mist py-16 md:py-24">
      <div className="max-w-[1220px] w-[88%] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-[13px] font-bold uppercase tracking-wider text-brand">Interactive demo</p>
          <h2 className="font-bold tracking-[-0.03em] leading-[1.12]" style={{ fontSize: "clamp(2.2rem, 3.6vw, 3.4rem)" }}>
            Inside a business inbox
          </h2>
          <p className="text-text-second text-[1.0625rem]">
            Explore a sample message and see how it becomes a lead for your team.
          </p>
          <label className="block text-[13px] font-semibold text-text-second">
            Demo business
            <select
              value={businessIdx}
              onChange={(e) => { setBusinessIdx(Number(e.target.value)); setHandedOff(false); }}
              className="mt-1.5 w-full px-3.5 py-2.5 rounded-[10px] border border-border-mid bg-surface text-[14px] font-semibold text-text-primary"
            >
              <option value={0}>Florist</option>
              <option value={1}>Café</option>
              <option value={2}>Barbershop</option>
            </select>
          </label>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a demo">
            <button
              type="button"
              aria-pressed={mode === "chat"}
              onClick={() => { setMode("chat"); setHandedOff(false); }}
              className={`px-4 py-2.5 rounded-[13px] text-[14px] font-semibold border ${
                mode === "chat" ? "bg-brand text-white border-brand" : "bg-surface text-text-second border-border-mid"
              }`}
            >
              WhatsApp inquiry
            </button>
            <button
              type="button"
              aria-pressed={mode === "messenger"}
              onClick={() => { setMode("messenger"); setHandedOff(false); }}
              className={`px-4 py-2.5 rounded-[13px] text-[14px] font-semibold border ${
                mode === "messenger" ? "bg-brand text-white border-brand" : "bg-surface text-text-second border-border-mid"
              }`}
            >
              Facebook Messenger
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface border border-border-mid rounded-[20px] p-6 md:p-8 shadow-[0_16px_36px_rgba(37,62,112,0.06)] space-y-5">
          <div className="flex items-center justify-between border-b border-border-mid pb-4">
            <div>
              <strong className="block text-[16px] text-text-primary">{biz.name}</strong>
              <span className="text-[12px] font-mono text-text-muted">
                {mode === "chat" ? "WhatsApp" : "Facebook Messenger"} · Example
              </span>
            </div>
          </div>

          <div className="space-y-3" aria-live="polite" aria-atomic="true">
            <p className="bg-mist border border-border-faint px-4 py-3 text-[15px] chat-bubble-in max-w-[85%]">
              {scene.ask}
            </p>
            <p className="ml-auto bg-brand text-white px-4 py-3 text-[15px] chat-bubble-out max-w-[85%]">
              {scene.answer}
            </p>
            {handedOff && (
              <p className="bg-success-faint text-success px-4 py-3 rounded-[13px] text-[14px] font-semibold">
                Lead saved as Qualified Lead. Ready for your team to follow up.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {!handedOff ? (
              <button
                type="button"
                onClick={() => setHandedOff(true)}
                className="btn-brand-gradient text-white px-5 py-2.5 rounded-[10px] text-[14px] font-semibold"
              >
                See the handoff
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setHandedOff(false)}
                  className="px-4 py-2.5 rounded-[10px] border border-border-mid text-[14px] font-semibold text-text-second"
                >
                  Replay example
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth("signup")}
                  className="btn-brand-gradient text-white px-5 py-2.5 rounded-[10px] text-[14px] font-semibold"
                >
                  Try free for 7 days
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
