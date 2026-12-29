import * as React from "react";

const CHANNELS = ["Google", "ChatGPT", "WhatsApp", "Facebook", "Instagram", "Messenger"];

export const ChannelStrip = () => (
  <div className="bg-mist border-y border-border-mid py-5">
    <div className="max-w-[1220px] w-[88%] mx-auto flex flex-wrap items-center justify-between gap-4 text-[14px] font-semibold text-text-second">
      {CHANNELS.map((ch) => (
        <span key={ch} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-surface border border-border-faint">
          {ch}
        </span>
      ))}
    </div>
  </div>
);
