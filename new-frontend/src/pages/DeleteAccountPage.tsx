import { ShieldAlert, Settings } from "lucide-react";
import { Link } from "react-router-dom";
import { isMobileApp } from "@/mobile/utils/platform";

export default function DeleteAccountPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-border p-8 text-center space-y-6">
        <div className="w-16 h-16 bg-danger-light text-danger rounded-2xl flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Delete Your Account</h1>
          <p className="text-sm text-text-secondary leading-relaxed">
            AutoApply AI now supports full, permanent account deletion directly within the application to ensure your privacy and data safety.
          </p>
        </div>

        <div className="bg-gray-50 rounded-xl p-6 border border-border space-y-4">
          <h3 className="font-bold text-text-primary text-sm uppercase tracking-wider">How to delete your account:</h3>
          <ol className="text-sm text-text-secondary text-left space-y-3 font-medium">
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center shrink-0 text-xs font-bold">1</span>
              Open the AutoApply AI {isMobileApp() ? 'app' : 'website'} and sign in.
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center shrink-0 text-xs font-bold">2</span>
              Navigate to <strong>Settings</strong>.
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center shrink-0 text-xs font-bold">3</span>
              Scroll down to the <strong>Danger Zone</strong>.
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center shrink-0 text-xs font-bold">4</span>
              Click <strong>Delete Account</strong> and confirm.
            </li>
          </ol>
        </div>

        <div className="pt-4 flex flex-col gap-3">
          <Link to="/settings" className="btn-primary py-3 w-full rounded-xl flex items-center justify-center gap-2 font-bold">
            <Settings className="w-5 h-5" />
            Go to Settings
          </Link>
          <div className="flex items-center justify-center gap-4 text-xs font-bold text-text-muted mt-2 uppercase tracking-wider">
            <a href="/privacy" className="hover:text-primary transition-colors">Privacy</a>
            <span>•</span>
            <a href="/terms" className="hover:text-primary transition-colors">Terms</a>
          </div>
        </div>
      </div>
    </div>
  );
}
