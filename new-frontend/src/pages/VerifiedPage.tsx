import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

// This page is served at https://autoapply-ai.duckdns.org/mobile-success
// It is the fallback destination when Chrome Custom Tab cannot redirect back
// to the native app via autoapplyai:// (Chrome blocks cross-origin custom scheme
// redirects on Android ≥ 92).
//
// WEB FLOW: Completely unaffected. Web users never reach this route.

function getAppSchemeUrl() {
  return "autoapplyai://sso-callback" + window.location.search + window.location.hash;
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: 56, height: 56 }}>
      <circle cx="28" cy="28" r="28" fill="#dcfce7" />
      <circle cx="28" cy="28" r="22" fill="#22c55e" />
      <path d="M18 28.5L24.5 35L38 21" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: 56, height: 56 }}
      className="spin-anim"
    >
      <circle cx="28" cy="28" r="22" stroke="#e0e7ff" strokeWidth="6" />
      <path
        d="M50 28C50 15.8497 40.1503 6 28 6"
        stroke="#6366f1"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LogoIcon() {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: 32, height: 32 }}>
      <rect width="40" height="40" rx="10" fill="#6366f1" />
      <path d="M20 8L32 28H8L20 8Z" fill="white" fillOpacity="0.9" />
      <circle cx="20" cy="30" r="4" fill="white" fillOpacity="0.7" />
    </svg>
  );
}

export default function MobileSuccessPage() {
  const [status, setStatus] = useState<"idle" | "attempting" | "done">("idle");
  const [pulseActive, setPulseActive] = useState(false);
  const [searchParams] = useSearchParams();

  // Parse type from URL (e.g. ?type=login or ?type=gmail)
  const type = searchParams.get("type") || "login";
  
  // Dynamic content based on type
  const content = {
    login: {
      title: "Preparing AutoApply AI",
      description: "We're getting everything ready for you.",
      badge: null,
      actionText: "If the app doesn't open automatically, tap the button below to continue.",
      buttonText: "Open AutoApply AI",
      showCheck: false,
      pulseColor: "#6366f1"
    },
    gmail: {
      title: searchParams.get("title") || "Gmail Connected",
      description: searchParams.get("description") || "Your Gmail account has been connected successfully.",
      badge: "Integration successful",
      actionText: "You can now return to AutoApply AI.\nYou may now safely close this browser.",
      buttonText: "Return to AutoApply AI",
      showCheck: true,
      pulseColor: "#22c55e"
    }
  }[type as 'login' | 'gmail'] || {
    title: searchParams.get("title") || "Success",
    description: searchParams.get("description") || "Operation completed successfully.",
    badge: "Success",
    actionText: "Please return to the AutoApply AI app.\nYou may now safely close this browser.",
    buttonText: "Return to AutoApply AI",
    showCheck: true,
    pulseColor: "#22c55e"
  };

  // Auto-attempt to open the app after a short delay
  useEffect(() => {
    const timer = setTimeout(() => {
      setPulseActive(true);
      attemptOpenApp();
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  function attemptOpenApp() {
    setStatus("attempting");
    try {
      window.location.href = getAppSchemeUrl();
    } catch {
      // Swallow
    }
    setTimeout(() => {
      setStatus("done");
      setPulseActive(false);
    }, 2500);
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; background: linear-gradient(135deg, #f0f4ff 0%, #faf5ff 50%, #f0fdf4 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes scaleIn { 0% { opacity: 0; transform: scale(0.5); } 70% { transform: scale(1.08); } 100% { opacity: 1; transform: scale(1); } }
        @keyframes pulse-ring { 0% { transform: scale(0.85); opacity: 0.6; } 50% { transform: scale(1.15); opacity: 0; } 100% { transform: scale(0.85); opacity: 0; } }
        @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .spin-anim { animation: spin 1s linear infinite; }
        .page-wrapper { animation: fadeInUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards; width: 100%; max-width: 400px; }
        .card { background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-radius: 24px; padding: 40px 32px 36px; box-shadow: 0 0 0 1px rgba(99, 102, 241, 0.08), 0 8px 32px rgba(0, 0, 0, 0.08), 0 2px 8px rgba(0, 0, 0, 0.04); text-align: center; }
        .logo-row { display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 32px; }
        .logo-name { font-size: 17px; font-weight: 700; color: #1e1b4b; letter-spacing: -0.3px; }
        .check-wrapper { position: relative; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 24px; animation: scaleIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) 0.2s both; }
        .pulse-ring { position: absolute; inset: -10px; border-radius: 50%; border: 3px solid var(--pulse-color, #22c55e); animation: pulse-ring 1.6s ease-out infinite; pointer-events: none; }
        .headline { font-size: 22px; font-weight: 700; color: #111827; letter-spacing: -0.5px; margin-bottom: 10px; line-height: 1.25; }
        .subtext { font-size: 14px; color: #6b7280; line-height: 1.65; margin-bottom: 8px; }
        .subtext-close { font-size: 13px; color: #9ca3af; line-height: 1.5; margin-bottom: 32px; font-weight: 500; white-space: pre-wrap; }
        .divider { height: 1px; background: linear-gradient(to right, transparent, #e5e7eb, transparent); margin-bottom: 28px; }
        .btn-return { display: block; width: 100%; padding: 15px 24px; border-radius: 14px; border: none; font-family: inherit; font-size: 15px; font-weight: 600; cursor: pointer; letter-spacing: -0.1px; transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease; position: relative; overflow: hidden; color: #fff; background: linear-gradient(135deg, #6366f1, #818cf8); box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4), 0 1px 3px rgba(99, 102, 241, 0.3); }
        .btn-return::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(255,255,255,0.15), transparent); border-radius: inherit; }
        .btn-return:active { transform: scale(0.97); box-shadow: 0 2px 8px rgba(99, 102, 241, 0.35); }
        .btn-return:hover { box-shadow: 0 6px 20px rgba(99, 102, 241, 0.5), 0 1px 3px rgba(99, 102, 241, 0.3); }
        .btn-return.shimmer-anim { background: linear-gradient(270deg, #6366f1 0%, #818cf8 40%, #a5b4fc 50%, #818cf8 60%, #6366f1 100%); background-size: 300% auto; animation: shimmer 2s linear infinite; }
        .status-badge { display: inline-flex; align-items: center; gap: 6px; background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d; border-radius: 20px; padding: 5px 12px; font-size: 12px; font-weight: 600; margin-bottom: 20px; letter-spacing: 0.1px; }
        .dot-green { width: 7px; height: 7px; background: #22c55e; border-radius: 50%; flex-shrink: 0; }
        .footer-note { margin-top: 20px; font-size: 12px; color: #9ca3af; text-align: center; }
      `}</style>

      <div className="page-wrapper">
        <div className="card">
          <div className="logo-row">
            <LogoIcon />
            <span className="logo-name">AutoApply AI</span>
          </div>

          <div className="check-wrapper">
            {pulseActive && (
              <div 
                className="pulse-ring" 
                style={{ "--pulse-color": content.pulseColor } as React.CSSProperties} 
              />
            )}
            {content.showCheck ? <CheckIcon /> : <SpinnerIcon />}
          </div>

          {content.badge && (
            <div className="status-badge">
              <div className="dot-green" />
              {content.badge}
            </div>
          )}

          <h1 className="headline">{content.title}</h1>

          <p className="subtext">
            {content.description}
          </p>
          <p className="subtext-close">
            {content.actionText}
          </p>

          <div className="divider" />

          <button
            className={`btn-return${status === "attempting" ? " shimmer-anim" : ""}`}
            onClick={attemptOpenApp}
          >
            {status === "attempting" ? "Opening AutoApply AI…" : content.buttonText}
          </button>
        </div>
      </div>
    </>
  );
}
