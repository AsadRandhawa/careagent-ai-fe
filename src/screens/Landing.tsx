import * as React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthModal } from "../components/AuthModal";
import { useAppStore } from "../store";
import landingReferenceHtml from "../landing-reference.html?raw";
import landingReferenceScript from "../landing-reference.js?raw";
import barberImage from "../assets/barber.jpg";
import cafeImage from "../assets/cafe.jpg";
import careagentLogo from "../assets/careagent.svg";
import facebookIcon from "../assets/facebook.svg";
import floristImage from "../assets/florist.jpg";
import flowersImage from "../assets/flowers.jpg";
import googleIcon from "../assets/google.svg";
import instagramIcon from "../assets/instagram.svg";
import messengerIcon from "../assets/messenger.svg";
import openaiIcon from "../assets/openai.svg";
import portraitImage from "../assets/portrait.jpg";
import whatsappIcon from "../assets/whatsapp.svg";
import "./landing-ref.css";

const BODY_PATTERN = /<body[^>]*>([\s\S]*?)<\/body>/i;

const assetUrls: Record<string, string> = {
  "assets/barber.jpg": barberImage,
  "assets/cafe.jpg": cafeImage,
  "assets/careagent.svg": careagentLogo,
  "assets/facebook.svg": facebookIcon,
  "assets/florist.jpg": floristImage,
  "assets/flowers.jpg": flowersImage,
  "assets/google.svg": googleIcon,
  "assets/instagram.svg": instagramIcon,
  "assets/messenger.svg": messengerIcon,
  "assets/openai.svg": openaiIcon,
  "assets/portrait.jpg": portraitImage,
  "assets/whatsapp.svg": whatsappIcon,
};

const referenceBody = Object.entries(assetUrls).reduce(
  (html, [asset, url]) => html.replaceAll(asset, url),
  landingReferenceHtml.match(BODY_PATTERN)?.[1] ?? "",
).replaceAll("https://careagent.flint-sol.com/login", "/login")
  .replaceAll("https://careagent.flint-sol.com/signup", "/signup")
  .replaceAll("Join Edge pilot", "View plans")

type CapturedListener = {
  target: EventTarget;
  type: string;
  listener: EventListenerOrEventListenerObject;
  options?: boolean | AddEventListenerOptions;
};

function runReferenceScript() {
  const listeners: CapturedListener[] = [];
  const originalAdd = EventTarget.prototype.addEventListener;
  const originalRemove = EventTarget.prototype.removeEventListener;

  EventTarget.prototype.addEventListener = function (
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ) {
    listeners.push({ target: this, type, listener, options });
    originalAdd.call(this, type, listener, options);
  };

  try {
    new Function(landingReferenceScript)();
  } catch (err) {
    console.error("[Landing] reference script error:", err);
  } finally {
    EventTarget.prototype.addEventListener = originalAdd;
  }

  return () => {
    listeners.forEach(({ target, type, listener, options }) => {
      originalRemove.call(target, type, listener, options);
    });
  };
}

export const Landing = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const token = useAppStore((state) => state.token);
  const [authOpen, setAuthOpen] = React.useState(false);
  const [authMode, setAuthMode] = React.useState<"login" | "signup">("login");
  const [redirectToBillingAfterLogin, setRedirectToBillingAfterLogin] = React.useState(false);

  const openAuth = React.useCallback((mode: "login" | "signup") => {
    setAuthMode(mode);
    setAuthOpen(true);
  }, []);

  const isLoggedIn = Boolean(
    token || (typeof window !== "undefined" && localStorage.getItem("careagent_token")),
  );

  React.useEffect(() => {
    if (location.pathname === "/login" || location.pathname === "/signup") {
      if (isLoggedIn) {
        navigate("/dashboard", { replace: true });
      } else {
        openAuth(location.pathname === "/login" ? "login" : "signup");
      }
    }
  }, [location.pathname, isLoggedIn, navigate, openAuth]);

  // Keep login/dashboard header buttons synced with auth state without
  // re-running landing-reference.js (which would duplicate observers/listeners).
  React.useEffect(() => {
    const loginButtons = Array.from(
      document.querySelectorAll<HTMLAnchorElement>("a.login, a.mobile-login"),
    );
    loginButtons.forEach((btn) => {
      if (isLoggedIn) {
        btn.textContent = "Dashboard";
        btn.setAttribute("href", "/dashboard");
      } else {
        btn.textContent = "Sign in";
        btn.setAttribute("href", "/login");
      }
    });
  }, [isLoggedIn]);

  React.useEffect(() => {
    const cleanupScript = runReferenceScript();
    const authLinks = Array.from(
      document.querySelectorAll<HTMLAnchorElement>(
        'a[href*="/login"], a[href*="/signup"], a.login, a.mobile-login',
      ),
    );
    const handleAuthClick = (event: MouseEvent) => {
      const link = event.currentTarget as HTMLAnchorElement;
      event.preventDefault();
      navigate(`${link.pathname}${link.search}`);
    };

    // Clean scroll-reveal animation for the Interactive Demo section
    const demoTargets = Array.from(
      document.querySelectorAll<HTMLElement>(".demo-copy, .demo-board, .demo-layout > *"),
    );
    demoTargets.forEach((el, i) => {
      el.classList.add("demo-reveal");
      el.style.transitionDelay = `${Math.min(i * 90, 240)}ms`;
    });
    const demoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            demoObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    demoTargets.forEach((el) => demoObserver.observe(el));

    // Floating shrink-on-scroll navbar animation
    const onScrollHeader = () => {
      const headerEl = document.querySelector<HTMLElement>(".landing-ref header");
      if (!headerEl) return;
      const scrollTop = Math.max(
        window.scrollY || 0,
        document.documentElement.scrollTop || 0,
        document.body.scrollTop || 0,
      );
      headerEl.classList.toggle("is-scrolled", scrollTop > 24);
    };
    onScrollHeader();
    window.addEventListener("scroll", onScrollHeader, { passive: true });
    document.addEventListener("scroll", onScrollHeader, { passive: true, capture: true });

    authLinks.forEach((link) => link.addEventListener("click", handleAuthClick));

    return () => {
      window.removeEventListener("scroll", onScrollHeader);
      document.removeEventListener("scroll", onScrollHeader, true);
      authLinks.forEach((link) => link.removeEventListener("click", handleAuthClick));
      demoObserver.disconnect();
      cleanupScript();
    };
  }, [navigate]);

  const handleLandingClick = React.useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    const edgePlanLink = target.closest<HTMLAnchorElement>('a[href*="edge_pilot"]');
    if (edgePlanLink) {
      event.preventDefault();
      if (isLoggedIn) {
        navigate("/billing");
      } else {
        setAuthMode("login");
        setRedirectToBillingAfterLogin(true);
        setAuthOpen(true);
      }
      return;
    }

    const pricingTab = target.closest<HTMLButtonElement>("[data-pricing-tab]");
    if (pricingTab) {
      const selected = pricingTab.dataset.pricingTab;
      const root = event.currentTarget;
      root.querySelectorAll<HTMLButtonElement>("[data-pricing-tab]").forEach((item) => {
        const active = item === pricingTab;
        item.setAttribute("aria-selected", String(active));
        item.tabIndex = active ? 0 : -1;
      });
      root.querySelectorAll<HTMLElement>("[data-pricing-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.pricingPanel !== selected;
      });
    }
  }, [isLoggedIn, navigate]);

  return (
    <>
      <div
        className="landing-ref"
        onClick={handleLandingClick}
        dangerouslySetInnerHTML={{ __html: referenceBody }}
      />
      <AuthModal
        isOpen={authOpen}
        onClose={() => {
          setAuthOpen(false);
          setRedirectToBillingAfterLogin(false);
          if (location.pathname === "/login" || location.pathname === "/signup") navigate("/");
        }}
        initialMode={authMode}
        redirectToBillingAfterLogin={redirectToBillingAfterLogin}
      />
    </>
  );
};
