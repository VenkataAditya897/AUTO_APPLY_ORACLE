import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Mail,
  Lock,
  Send,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import API from "@/services/api";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [strength, setStrength] = useState(0); // 0, 1, 2, 3
  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let s = 0;
    if (password.length > 5) s++;
    if (password.length > 8 && /[A-Z]/.test(password) && /[0-9]/.test(password))
      s++;
    if (password.length > 10 && /[^A-Za-z0-9]/.test(password)) s++;
    setStrength(s);
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await register(email, password);

      navigate("/login");
    } catch (err: any) {
      if (err.message.toLowerCase().includes("exists")) {
        setError("User already exists. Redirecting to login...");

        setTimeout(() => {
          navigate("/login");
        }, 1500);

        return;
      }

      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col lg:flex-row bg-bg">
      {/* Left Panel */}
      <div className="hidden lg:flex w-[45%] xl:w-[55%] bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-950 p-12 xl:p-20 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]" />

        <div className="relative z-10">
          <div
            className="flex items-center gap-2 mb-12 cursor-pointer"
            onClick={() => navigate("/")}
          >
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <Send className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-2xl text-white tracking-tight">
              AutoApply.ai
            </span>
          </div>

          <h2 className="text-4xl xl:text-5xl font-extrabold text-white leading-tight mb-8 tracking-tight max-w-lg">
            Land your dream job with AI automation
          </h2>
          <p className="text-base xl:text-lg text-white/60 mb-12 max-w-sm font-medium">
            Join thousands of professionals using AutoApply to handle their job
            application outreach.
          </p>

          <ul className="space-y-6">
            {[
              "Monitor Telegram job channels 24/7",
              "AI-generated personalized emails",
              "Profile-matched applications",
              "Track all your outreach in one place",
            ].map((text, i) => (
              <li
                key={i}
                className="flex items-center gap-4 text-white/80 font-semibold text-sm"
              >
                <div className="w-6 h-6 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                </div>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 text-white/40 text-[10px] font-bold uppercase tracking-widest">
          © 2026 AutoApply.ai · Professional Automation
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 lg:p-6 bg-bg-secondary relative">
        <div
          className="lg:hidden absolute top-8 left-8 flex items-center gap-2 cursor-pointer"
          onClick={() => navigate("/")}
        >
          <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center">
            <Send className="w-4 h-4" />
          </div>
          <span className="font-bold text-lg text-text-primary tracking-tight">
            AutoApply.ai
          </span>
        </div>

        <div className="w-full max-w-md mt-16 lg:mt-0">
          <div className="mb-6 lg:mb-8 text-center lg:text-left">
            <h1 className="text-3xl font-extrabold text-text-primary mb-2 tracking-tight">
              Create an account
            </h1>
            <p className="text-sm font-medium text-text-muted">
              Already have an account?{" "}
              <Link
                to="/login"
                className="text-primary font-bold hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-6 bg-white"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-text-secondary mb-2">
                  Email Address
                </label>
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
                <label className="block text-sm font-semibold text-text-secondary mb-2">
                  Create Password
                </label>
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
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="flex gap-1.5 mt-3">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className={cn(
                        "h-1 flex-1 rounded-full bg-gray-100 transition-all duration-500",
                        strength > i &&
                          (i === 0
                            ? "bg-danger"
                            : i === 1
                              ? "bg-warning"
                              : "bg-success"),
                      )}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-text-secondary mb-2">
                  Confirm Password
                </label>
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

              <div className="flex items-start">
                <input
                  type="checkbox"
                  id="terms"
                  required
                  className="mt-1 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary focus:ring-offset-0"
                />
                <label
                  htmlFor="terms"
                  className="ml-3 text-xs text-text-muted leading-relaxed select-none"
                >
                  I agree to the{" "}
                  <a href="#" className="text-primary hover:underline">
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a href="#" className="text-primary hover:underline">
                    Privacy Policy
                  </a>
                  .
                </label>
              </div>

              {error && (
                <div className="flex items-center gap-3 p-3 bg-danger-light text-danger rounded-lg border border-danger-border text-sm font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    Create Account
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
