import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Send, Mail, Lock, Eye, EyeOff, AlertCircle, ArrowLeft } from "lucide-react";
import { useSignIn, useSignUp, useAuth } from "@clerk/clerk-react";
import { motion, AnimatePresence } from "framer-motion";
import { getOAuthRedirectUrl, startMobileGoogleSignUp } from "../mobile/utils/auth";
import { isMobileApp } from "../mobile/utils/platform";

export default function LoginPage() {
  const [step, setStep] = useState<"signIn" | "forgotPasswordEmail" | "forgotPasswordCode" | "secondFactorCode">("signIn");
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  
  const { signIn, setActive, isLoaded } = useSignIn();
  const { signUp, isLoaded: isSignUpLoaded } = useSignUp();
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      navigate("/dashboard");
    }
  }, [isLoaded, isSignedIn, navigate]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;
    setLoading(true);
    setError("");

    try {
      const result = await signIn.create({
        identifier: email,
        password,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        navigate("/dashboard");
      } else if (result.status === "needs_second_factor") {
        const emailCodeFactor = result.supportedSecondFactors?.find(f => f.strategy === "email_code");
        if (emailCodeFactor) {
          await signIn.prepareSecondFactor({ strategy: "email_code" });
          setStep("secondFactorCode");
          setError(""); // clear error
        } else {
          setError("Additional verification required. Please check your settings.");
        }
      } else {
        console.log("Clerk Sign-In Response:", result);
        setError("Further verification required. Please check your email for a verification code.");
      }
    } catch (err: any) {
      console.error("Clerk Sign-In Error:", err);
      if (err.errors?.[0]?.code === 'session_exists') {
        navigate('/dashboard');
        return;
      }
      const errMessage = err.errors?.[0]?.message || "Invalid email or password";
      setError(errMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSecondFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;
    setLoading(true);
    setError("");
    try {
      const result = await signIn.attemptSecondFactor({
        strategy: "email_code",
        code: otp,
      });
      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        navigate("/dashboard");
      } else {
        setError("Further verification required.");
      }
    } catch (err: any) {
      console.error("Clerk 2FA Error:", err);
      const errMessage = err.errors?.[0]?.message || "Invalid verification code";
      setError(errMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isLoaded) return;
    
    if (!email) {
      setError("Please enter your email address first.");
      setStep("forgotPasswordEmail");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: email,
      });
      setStep("forgotPasswordCode");
    } catch (err: any) {
      setError(err.errors?.[0]?.message || "Failed to send reset email");
      setStep("forgotPasswordEmail");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;
    setLoading(true);
    setError("");
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code: otp,
        password: newPassword,
      });
      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        navigate("/dashboard");
      } else {
        console.log("Clerk Reset Password Response:", result);
        setError("Further verification required.");
      }
    } catch (err: any) {
      console.error("Clerk Reset Error:", err);
      const errMessage = err.errors?.[0]?.message || "Invalid verification code or password not strong enough";
      setError(errMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSSO = async () => {
    if (!isLoaded || !isSignUpLoaded) return;

    // --- Mobile (Capacitor) ---
    // Open OAuth in a Chrome Custom Tab via @capacitor/browser.
    // signUp.create() seamlessly handles BOTH new and existing users.
    // New users will enter the onboarding flow; existing users will go to dashboard.
    // Capacitor's localhost origin is never involved.
    // Android intercepts autoapplyai://sso-callback via the intent filter.
    if (isMobileApp()) {
      setLoading(true);
      setError("");
      try {
        await startMobileGoogleSignUp(signUp);
        // Browser tab is now open — appUrlOpen will handle the rest.
      } catch (err: any) {
        console.error("Mobile Google SSO error:", err);
        setError(err.errors?.[0]?.message || "Failed to start Google authentication. Please try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // --- Web (unchanged) ---
    signIn.authenticateWithRedirect({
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
            Welcome back to the future of job hunting
          </h2>
          <p className="text-base xl:text-lg text-white/60 mb-12 max-w-sm font-medium">
            Your automated job applications are running. Sign in to check your latest interview requests.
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
            <h1 className="text-3xl font-extrabold text-text-primary mb-2 tracking-tight">
              {step === "signIn" ? "Sign in" : "Reset Password"}
            </h1>
            <p className="text-sm font-medium text-text-muted">
              {step === "signIn" ? (
                <>
                  Don't have an account?{" "}
                  <Link to="/register" className="text-primary font-bold hover:underline">
                    Create one
                  </Link>
                </>
              ) : (
                "Enter your details to reset your password"
              )}
            </p>
          </div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6 bg-white shadow-sm border border-border">
            
            {step === "signIn" && (
              <form onSubmit={handleSignIn} className="space-y-4">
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
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-text-secondary">Password</label>
                    <button 
                      type="button" 
                      onClick={() => setStep("forgotPasswordEmail")}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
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
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-placeholder hover:text-text-primary transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="flex flex-col gap-2 p-3 bg-danger-light text-danger rounded-lg border border-danger-border text-sm font-medium animate-in fade-in slide-in-from-top-1">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <pre className="whitespace-pre-wrap font-sans font-medium text-xs w-full overflow-x-auto">{error}</pre>
                    </div>
                    {error.toLowerCase().includes("breach") && (
                       <button
                         type="button"
                         onClick={() => handleForgotPassword()}
                         className="text-left font-bold underline hover:text-danger-dark"
                       >
                         Click here to reset your password.
                       </button>
                    )}
                  </div>
                )}

                <button type="submit" disabled={loading} className="w-full btn-primary py-2.5 flex items-center justify-center gap-2">
                  {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Sign In"}
                </button>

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
              </form>
            )}

            {step === "forgotPasswordEmail" && (
              <form onSubmit={handleForgotPassword} className="space-y-4">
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
                {error && (
                  <div className="flex items-center gap-3 p-3 bg-danger-light text-danger rounded-lg border border-danger-border text-sm font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {error}
                  </div>
                )}
                <div className="pt-2 flex flex-col gap-3">
                  <button type="submit" disabled={loading} className="w-full btn-primary py-2.5 flex items-center justify-center">
                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Send Reset Code"}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => { setStep("signIn"); setError(""); }}
                    className="w-full flex items-center justify-center gap-2 py-2 text-sm font-bold text-text-muted hover:text-text-primary transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to sign in
                  </button>
                </div>
              </form>
            )}

            {step === "forgotPasswordCode" && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-text-secondary mb-2">Verification Code</label>
                  <p className="text-xs text-text-muted mb-3">We sent a 6-digit code to {email}</p>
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

                <div>
                  <label className="block text-sm font-semibold text-text-secondary mb-2">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-placeholder" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input pl-10 pr-10"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-placeholder hover:text-text-primary transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-3 p-3 bg-danger-light text-danger rounded-lg border border-danger-border text-sm font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {error}
                  </div>
                )}
                
                <div className="pt-2 flex flex-col gap-3">
                  <button type="submit" disabled={loading} className="w-full btn-primary py-2.5 flex items-center justify-center">
                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Reset Password & Sign In"}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => { setStep("signIn"); setError(""); }}
                    className="w-full flex items-center justify-center gap-2 py-2 text-sm font-bold text-text-muted hover:text-text-primary transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to sign in
                  </button>
                </div>
              </form>
            )}

            {step === "secondFactorCode" && (
              <form onSubmit={handleSecondFactor} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-text-secondary mb-2">Device Verification</label>
                  <p className="text-xs text-text-muted mb-3">To secure your account, we sent a 6-digit code to {email}</p>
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

                {error && (
                  <div className="flex items-start gap-2 p-3 bg-danger-light text-danger rounded-lg border border-danger-border text-sm font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    {error}
                  </div>
                )}
                
                <div className="pt-2 flex flex-col gap-3">
                  <button type="submit" disabled={loading} className="w-full btn-primary py-2.5 flex items-center justify-center">
                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Verify & Sign In"}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => { setStep("signIn"); setOtp(""); setError(""); }}
                    className="w-full flex items-center justify-center gap-2 py-2 text-sm font-bold text-text-muted hover:text-text-primary transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to sign in
                  </button>
                </div>
              </form>
            )}

          </motion.div>
        </div>
      </div>
    </div>
  );
}

