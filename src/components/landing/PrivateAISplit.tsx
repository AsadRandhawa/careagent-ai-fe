import * as React from "react";

export const PrivateAISplit = ({ onOpenAuth }: { onOpenAuth: (mode: "login" | "signup") => void }) => (
  <section id="privacy" className="dark-band text-white py-16 md:py-24">
    <div className="max-w-[1220px] w-[88%] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div className="lg:col-span-6 flex justify-center">
        <div className="w-full max-w-[420px] rounded-[26px] border border-white/15 bg-white/5 p-8 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-[17px] bg-brand/30 border border-[#8fbaff] flex items-center justify-center font-mono text-[13px] font-bold text-[#a9c5ff]">
            LOCAL
          </div>
          <p className="text-[14px] text-[#dee8fc]">
            OpenAI-compatible inference endpoint
          </p>
        </div>
      </div>
      <div className="lg:col-span-6 space-y-4">
        <p className="text-[13px] font-bold uppercase tracking-wider text-[#a9c5ff]">Private AI</p>
        <h2 className="font-bold tracking-[-0.03em] leading-[1.12] text-white" style={{ fontSize: "clamp(2.2rem, 3.6vw, 3.4rem)" }}>
          Run AI on your own hardware
        </h2>
        <p className="text-[#dee8fc] text-[1.0625rem]">
          Use CareAgent’s hosted OpenAI model or connect a reachable OpenAI-compatible local inference server.
        </p>
        <p className="text-[#a9c5ff] text-[14px]">
          Knowledge-base indexing still uses OpenAI embeddings, and WhatsApp/Facebook still process messages sent through their services.
        </p>
        <button
          type="button"
          onClick={() => onOpenAuth("signup")}
          className="px-6 py-3 rounded-[10px] bg-white text-navy font-semibold text-[15px] hover:bg-mist transition-colors"
        >
          Try CareAgent for 7 days
        </button>
      </div>
    </div>
  </section>
);
