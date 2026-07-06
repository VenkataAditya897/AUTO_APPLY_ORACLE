import { useState, useEffect } from "react";
import { CheckCircle2 } from "lucide-react";

const APP_SCHEME_URL = "autoapplyai://gmailconnected";

// This page is served at https://autoapply-ai.duckdns.org/gmailconnected
// It is used exclusively as a fallback for the Capacitor mobile app OAuth flow.

export default function GmailConnectedPage() {
  const [status, setStatus] = useState<"idle" | "attempting" | "done">("idle");
  const [pulseActive, setPulseActive] = useState(false);

  useEffect(() => {
    // Start animation pulse
    setPulseActive(true);

    // Immediately attempt to deep-link back to the app
    const timer = setTimeout(() => {
      setStatus("attempting");
      window.location.href = APP_SCHEME_URL;
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  const handleManualReturn = () => {
    setStatus("attempting");
    window.location.href = APP_SCHEME_URL;
  };

  return (
    <>
      <style>{`
        /* Inline styles for speed & reliability, matching LoginSuccessPage */
        .page-wrapper {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%);
          font-family: system-ui, -apple-system, sans-serif;
          padding: 24px;
        }

        .card {
          background: white;
          border-radius: 24px;
          padding: 40px 32px;
          width: 100%;
          max-width: 400px;
          box-shadow: 0 20px 40px -12px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.02);
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          position: relative;
          overflow: hidden;
        }

        .logo-row {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 32px;
        }

        .logo-icon {
          width: 32px;
          height: 32px;
          color: #2563eb;
        }

        .logo-name {
          font-size: 20px;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.5px;
        }

        .check-wrapper {
          position: relative;
          width: 80px;
          height: 80px;
          margin-bottom: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .check-icon {
          width: 48px;
          height: 48px;
          color: #10b981;
          position: relative;
          z-index: 10;
        }

        .pulse-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: #10b981;
          opacity: 0;
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        @keyframes pulse {
          0% { transform: scale(0.5); opacity: 0.3; }
          100% { transform: scale(1.5); opacity: 0; }
        }

        .headline {
          font-size: 24px;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 12px;
          letter-spacing: -0.5px;
        }

        .subtext {
          font-size: 15px;
          color: #64748b;
          line-height: 1.6;
          margin-bottom: 32px;
          font-weight: 500;
        }

        .divider {
          width: 100%;
          height: 1px;
          background: #e2e8f0;
          margin-bottom: 32px;
        }

        .btn-return {
          background: #2563eb;
          color: white;
          border: none;
          padding: 16px 32px;
          border-radius: 16px;
          font-size: 16px;
          font-weight: 700;
          width: 100%;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 4px 12px rgba(37,99,235,0.2);
        }

        .btn-return:active {
          transform: scale(0.98);
        }

        .footer-note {
          margin-top: 24px;
          font-size: 13px;
          color: #94a3b8;
          font-weight: 500;
        }
      `}</style>

      <div className="page-wrapper">
        <div className="card">
          <div className="logo-row">
            <svg className="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            <span className="logo-name">AutoApply AI</span>
          </div>

          <div className="check-wrapper">
            {pulseActive && <div className="pulse-ring" />}
            <CheckCircle2 className="check-icon" />
          </div>

          <h1 className="headline">Gmail Connected Successfully</h1>

          <p className="subtext">
            Your Gmail account has been connected successfully.<br /><br />
            You may now close this browser and return to the AutoApply AI app.
          </p>

          <div className="divider" />

          <button 
            className={`btn-return ${status === "attempting" ? "shimmer-anim" : ""}`}
            onClick={handleManualReturn}
          >
            {status === "attempting" ? "Opening AutoApply AI..." : "Return to AutoApply AI"}
          </button>
        </div>

        <p className="footer-note">
          You can safely close this browser.
        </p>
      </div>
    </>
  );
}
