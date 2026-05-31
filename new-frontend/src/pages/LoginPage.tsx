import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Mail,
  Lock,
  Send,
  CheckCircle2,
  Eye,
  EyeOff,
  AlertCircle,
  Chrome,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import API from "@/services/api";
import { motion } from "motion/react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const user = await login(email, password);

      if (user.isOnboarded) {
        navigate("/dashboard");
      } else {
        navigate("/onboarding");
      }
    } catch (err: any) {
      setError(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col lg:flex-row bg-bg">
      {/* Left Panel */}
      <div className="hidden lg:flex w-[45%] xl:w-[55%] bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-950 p-12 xl:p-20 flex-col justify-between relative overflow-hidden">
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
            Automate your job applications with AI
          </h2>
          <p className="text-base xl:text-lg text-white/60 mb-12 max-w-sm font-medium">
            Join thousands of professionals using AutoApply to handle their job application outreach.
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
              Welcome back
            </h1>
            <p className="text-sm font-medium text-text-muted">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="text-primary font-bold hover:underline"
              >
                Sign up
              </Link>
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-6 bg-white"
          >
            <form onSubmit={handleSubmit} className="space-y-5">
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
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold text-text-secondary">
                    Password
                  </label>
                  <a
                    href="#"
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Forgot password?
                  </a>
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-placeholder hover:text-text-primary"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="remember"
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary focus:ring-offset-0"
                />
                <label
                  htmlFor="remember"
                  className="ml-3 text-sm text-text-secondary select-none"
                >
                  Remember me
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
                className="w-full btn-primary py-3"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  "Sign in"
                )}
              </button>

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border"></div>
                </div>
                <div className="relative flex justify-center text-xs text-text-placeholder bg-white px-3 font-medium">
                  or continue with
                </div>
              </div>

              <button
                type="button"
                className="btn-secondary w-full flex items-center justify-center gap-2"
              >
                <Chrome className="w-4 h-4" />
                <span>Continue with Google</span>
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

// ArrowRight needed for button
const ArrowRight = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12h14"></path>
    <path d="m12 5 7 7-7 7"></path>
  </svg>
);
