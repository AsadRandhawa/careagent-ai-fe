import * as React from "react";
import { Logo } from "../Logo";

interface LandingHeaderProps {
  onOpenAuth: (mode: "login" | "signup") => void;
}

export const LandingHeader = ({ onOpenAuth }: LandingHeaderProps) => {
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <header
      className="sticky top-0 z-40 h-[70px] border-b border-border-mid"
      style={{ backgroundColor: "rgba(255, 255, 255, 0.94)", backdropFilter: "blur(16px)" }}
    >
      <div className="max-w-[1220px] w-[88%] mx-auto h-full flex items-center justify-between gap-4">
        <a href="#top" className="flex items-center flex-shrink-0">
          <Logo variant="full" size="md" />
        </a>

        <nav id="main-nav" aria-label="Main navigation" className="hidden lg:flex items-center gap-7 text-[15px] font-medium text-text-second">
          <a href="#how-it-works" className="hover:text-brand transition-colors">How it works</a>
          <a href="#demo" className="hover:text-brand transition-colors">Demo</a>
          <a href="#privacy" className="hover:text-brand transition-colors">Private AI</a>
          <a href="#pricing" className="hover:text-brand transition-colors">Pricing</a>
          <a href="#faq" className="hover:text-brand transition-colors">FAQ</a>
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenAuth("login")}
            className="hidden lg:inline-flex px-3 py-2 text-[14px] font-semibold text-text-primary hover:text-brand transition-colors"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth("signup")}
            className="btn-brand-gradient text-white px-4 py-2.5 rounded-[10px] text-[14px] font-semibold transition-all"
          >
            Start free trial
          </button>
          <button
            type="button"
            aria-controls="main-nav"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation"
            onClick={() => setMenuOpen((v) => !v)}
            className="lg:hidden w-11 h-11 flex flex-col items-center justify-center gap-1.5 rounded-[10px] border border-border-mid"
          >
            <span
              className="w-5 h-0.5 bg-text-primary transition-transform duration-200"
              style={{ transform: menuOpen ? "translateY(4px) rotate(45deg)" : "none" }}
            />
            <span
              className="w-5 h-0.5 bg-text-primary transition-transform duration-200"
              style={{ transform: menuOpen ? "translateY(-4px) rotate(-45deg)" : "none" }}
            />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="lg:hidden bg-surface border-b border-border-mid px-6 py-4 space-y-2 shadow-[0_14px_20px_rgba(16,32,68,0.07)]">
          <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="block py-2 text-[15px] font-medium text-text-second">How it works</a>
          <a href="#demo" onClick={() => setMenuOpen(false)} className="block py-2 text-[15px] font-medium text-text-second">Demo</a>
          <a href="#privacy" onClick={() => setMenuOpen(false)} className="block py-2 text-[15px] font-medium text-text-second">Private AI</a>
          <a href="#pricing" onClick={() => setMenuOpen(false)} className="block py-2 text-[15px] font-medium text-text-second">Pricing</a>
          <a href="#faq" onClick={() => setMenuOpen(false)} className="block py-2 text-[15px] font-medium text-text-second">FAQ</a>
          <button
            type="button"
            onClick={() => { setMenuOpen(false); onOpenAuth("login"); }}
            className="w-full text-left py-2 text-[15px] font-semibold text-brand"
          >
            Sign in
          </button>
        </div>
      )}
    </header>
  );
};
