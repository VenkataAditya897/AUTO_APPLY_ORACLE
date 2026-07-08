import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, Send, CheckCircle2, AlertCircle, Eye, EyeOff, ArrowRight } from "lucide-react";
import { useSignUp, useAuth, useClerk } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { getOAuthRedirectUrl, startMobileGoogleSignUp } from "../mobile/utils/auth";
import { isMobileApp } from "../mobile/utils/platform";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [strength, setStrength] = useState(0);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [showOTP, setShowOTP] = useState(false);
  const [otp, setOtp] = useState("");

  const { signUp, isLoaded } = useSignUp();
  const { isSignedIn } = useAuth();
  const { client, setActive } = useClerk();
  const navigate = useNavigate();

  useEffect(() => {
    // Early redirect for already-authenticated users landing on /register.
    // Guard: skip when showOTP=true — the OTP completion handler owns navigation
    // at that point. Without this guard, setActive() inside the OTP handler
    // makes isSignedIn=true, which triggers this effect to navigate("/dashboard"),
    // overriding the explicit navigate("/onboarding") call in the handler.
    if (isLoaded && isSignedIn && !showOTP) {
      navigate("/dashboard");
    }
  }, [isLoaded, isSignedIn, showOTP, navigate]);


  useEffect(() => {
    let s = 0;
    if (password.length > 5) s++;
    if (password.length > 8 && /[A-Z]/.test(password) && /[0-9]/.test(password)) s++;
    if (password.length > 10 && /[^A-Za-z0-9]/.test(password)) s++;
    setStrength(s);
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isLoaded) return;
    setLoading(true);
    setError("");

    if (!showOTP && !termsAccepted) {
      setError("You must accept the Terms & Conditions and Privacy Policy to continue.");
      setLoading(false);
      return;
    }

    if (showOTP) {
      try {
        const completeSignUp = await signUp.attemptEmailAddressVerification({
          code: otp,
        });
        
        if (completeSignUp.status !== 'complete') {
          console.log(JSON.stringify(completeSignUp, null, 2));
          setError("Additional verification required.");
          setLoading(false);
          return;
        }

        if (completeSignUp.status === 'complete') {
          await setActive({ session: completeSignUp.createdSessionId });
          // New users must complete onboarding before reaching the dashboard.
          // On web, AuthGuard was catching this (user.isOnboarded===false → redirect).
          // On mobile, the Clerk webhook race means user===null when AuthGuard fires,
          // so the `user && !user.isOnboarded` guard never triggers. Routing explicitly
          // to /onboarding is correct for both platforms.
          navigate("/onboarding");
        }
      } catch (err: any) {
        setError(err.errors?.[0]?.message || "Invalid verification code");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    try {
      const result = await signUp.create({
        emailAddress: email,
        password,
      });

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
        navigate("/onboarding");
        return;
      }

      // Send the OTP
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setShowOTP(true);
    } catch (err: any) {
      const code = err.errors?.[0]?.code || "";
      const msg = err.errors?.[0]?.message || "";
      
      // Auto-recover if session already exists for this client
      if (code === "session_exists" || msg.toLowerCase().includes("session") || msg.toLowerCase().includes("logged in")) {
        console.log("[auth] Recovering from existing session state...");
        if (client.activeSessions.length > 0) {
           await setActive({ session: client.activeSessions[0].id });
           navigate("/onboarding");
           return;
        } else if (isSignedIn) {
           navigate("/onboarding");
           return;
        }
      }
      
      setError(msg || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSSO = async () => {
    if (!isLoaded) return;
    if (!termsAccepted) {
      setError("You must accept the Terms & Conditions and Privacy Policy to continue.");
      return;
    }

    // --- Mobile (Capacitor) ---
    // Open OAuth in a Chrome Custom Tab via @capacitor/browser.
    // signUp.create() fetches the OAuth URL from Clerk WITHOUT navigating
    // the WebView, so Capacitor's localhost origin is never involved.
    if (isMobileApp()) {
      setLoading(true);
      setError("");
      try {
        await startMobileGoogleSignUp(signUp);
        // Browser tab is now open — appUrlOpen will handle the rest.
      } catch (err: any) {
        console.error("Mobile Google Sign-Up SSO error:", err);
        setError(err.errors?.[0]?.message || "Failed to start Google authentication. Please try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // --- Web (unchanged) ---
    signUp.authenticateWithRedirect({
      strategy: "oauth_google",
      redirectUrl: getOAuthRedirectUrl(),
      redirectUrlComplete: "/dashboard",
    });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-bg">
      {/* Left Panel */}
      <div className="hidden lg:flex w-[45%] xl:w-[55%] bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-950 p-12 xl:p-20 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-12 cursor-pointer" onClick={() => navigate("/")}>
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <Send className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-2xl text-white tracking-tight">AutoApply AI</span>
          </div>
          
          <h2 className="text-4xl xl:text-5xl font-extrabold text-white leading-tight mb-8 tracking-tight max-w-lg">
            Land your dream job with AI automation
          </h2>
          <p className="text-base xl:text-lg text-white/60 mb-12 max-w-sm font-medium">
            Join thousands of professionals using AutoApply to handle their job application outreach.
          </p>
        </div>

        <div className="relative z-10 text-white/40 text-[10px] font-bold uppercase tracking-widest">
          © 2026 AutoApply AI · Professional Automation
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 lg:p-6 bg-slate-50 relative overflow-hidden">
        {/* Subtle Ambient Background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl mix-blend-multiply" />
          <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl mix-blend-multiply" />
        </div>

        <div className="w-full max-w-md mt-10 lg:mt-0 relative z-10">
          {/* Mobile Branding */}
          <div className="flex lg:hidden items-center justify-center mb-8 cursor-pointer" onClick={() => navigate("/")}>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-md">
                <Send className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-2xl text-text-primary tracking-tight">AutoApply AI</span>
            </div>
          </div>

          <div className="mb-6 lg:mb-8 text-center lg:text-left">
            <h1 className="text-3xl font-extrabold text-text-primary mb-2 tracking-tight">Create an account</h1>
            <p className="text-sm font-medium text-text-muted">
              Already have an account?{" "}
              <Link to="/login" className="text-primary font-bold hover:underline">
                Sign in
              </Link>
            </p>
          </div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6 bg-white shadow-sm border border-border">
            {showOTP ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-text-secondary mb-2">Enter Verification Code</label>
                  <p className="text-xs text-text-muted mb-4">We sent a 6-digit code to your email.</p>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="input text-center tracking-widest text-lg font-mono"
                      placeholder="------"
                      maxLength={6}
                    />
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-3 p-3 bg-danger-light text-danger rounded-lg border border-danger-border text-sm font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {error}
                  </div>
                )}

                <button type="submit" disabled={loading} className="w-full btn-primary py-3 flex items-center justify-center gap-2">
                  {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Verify Account<ArrowRight className="w-4 h-4" /></>}
                </button>
              </form>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-text-secondary mb-2">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-placeholder" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input pl-10"
                    placeholder="name@company.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-text-secondary mb-2">Create Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-placeholder" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input pl-10 pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-placeholder hover:text-text-primary"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                
                <div className="flex gap-1.5 mt-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className={cn("h-1 flex-1 rounded-full bg-gray-100 transition-all duration-500", strength > i && (i === 0 ? "bg-danger" : i === 1 ? "bg-warning" : "bg-success"))} />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-text-secondary mb-2">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-placeholder" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="input pl-10"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2 mt-2">
                <input
                  type="checkbox"
                  id="terms"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary shrink-0"
                />
                <label htmlFor="terms" className="text-sm text-text-muted leading-snug">
                  I agree to the{" "}
                  <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-semibold">Terms & Conditions</a>
                  {" "}and{" "}
                  <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-semibold">Privacy Policy</a>
                </label>
              </div>

              {error && (
                <div className="flex items-center gap-3 p-3 bg-danger-light text-danger rounded-lg border border-danger-border text-sm font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="w-full btn-primary py-2.5 flex items-center justify-center gap-2">
                {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Create account"}
              </button>
            </form>
            )}

            {!showOTP && (
              <div className="mt-6">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-text-muted font-medium">Or continue with</span>
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    onClick={handleGoogleSSO}
                    type="button"
                    className="w-full flex justify-center items-center gap-3 px-4 py-2.5 border border-border rounded-lg shadow-sm bg-white text-sm font-bold text-text-primary hover:bg-bg-secondary transition-all"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    Google
                  </button>
                  <p className="text-[10px] text-text-muted mt-4 leading-tight text-center px-2">
                    We only use your Gmail connection to generate and send job application emails on your behalf. We do not sell your Google data. We do not use your Google data for advertising. We only access the data necessary to provide AutoApply AI functionality.
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

