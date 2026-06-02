import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Star, Zap, Crown, CheckCircle2, X, Info } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '@/services/api';

// Need to declare Razorpay on window for TypeScript
declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function PricingPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async (planToUpgrade: string) => {
    setLoading(true);
    try {
      // 1. Create order on backend
      const orderRes = await API.post('/payments/create-order', { plan: planToUpgrade });
      const { order_id, amount, currency } = orderRes.data;

      // 2. Initialize Razorpay options
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || '', // Frontend needs public key if not configured globally, but Razorpay works if you just provide it. Actually, standard checkout often needs key_id. 
        // Wait, for standard integration, the key is passed here.
        amount: amount,
        currency: currency,
        name: "AutoApply.ai",
        description: `Upgrade to ${planToUpgrade}`,
        order_id: order_id,
        handler: async function (response: any) {
          try {
            // 3. Verify signature on backend
            await API.post('/payments/verify-payment', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              plan: planToUpgrade
            });
            
            // 4. Update UI
            alert(`Welcome to ${planToUpgrade}! Your account has been upgraded.`);
            await refreshUser();
            navigate('/profile');
          } catch (err: any) {
            console.error(err);
            alert(err.response?.data?.detail || "Payment verification failed.");
          }
        },
        prefill: {
          name: user?.firstName ? `${user.firstName} ${user.lastName}` : "",
          email: user?.email || ""
        },
        theme: {
          color: "#0F172A" // Primary color
        }
      };

      const rzp = new window.Razorpay(options);
      
      rzp.on('payment.failed', function (response: any) {
        console.error("Payment failed", response.error);
        alert("Payment failed or was cancelled. Please try again.");
      });
      
      rzp.open();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.detail || "Failed to initialize payment gateway.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-8 md:py-12 max-w-5xl mx-auto animate-fade-in">
      <div className="text-center mb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-bold text-sm mb-6"
        >
          <Crown className="w-4 h-4" />
          Upgrade your workflow
        </motion.div>
        <h1 className="text-4xl md:text-5xl font-extrabold text-text-primary tracking-tight mb-4">
          Automate without limits.
        </h1>
        <p className="text-lg text-text-muted max-w-2xl mx-auto font-medium">
          Choose the plan that fits your career goals. Stop wasting time applying manually.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {/* Free Plan */}
        <div className="card bg-white border border-border p-8 rounded-3xl shadow-sm flex flex-col relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
            <Star className="w-32 h-32 text-text-primary" />
          </div>
          <div className="relative z-10 flex-1">
            <h3 className="text-2xl font-bold text-text-primary mb-2">7-Day Free Trial</h3>
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-4xl font-extrabold text-text-primary">₹0</span>
              <span className="text-text-muted font-bold">/ 7 days</span>
            </div>
            <p className="text-sm text-text-muted font-medium mb-8">
              Perfect for dipping your toes and trying out the AI automation.
            </p>

            <ul className="space-y-4 mb-8">
              {[
                "Jobs sent directly to your account",
                "5 job applications limit",
                "1 Telegram channel monitored",
                "Auto-generated emails"
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-3 text-sm font-bold text-text-secondary">
                  <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 text-primary" />
                  </div>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <button 
            disabled
            className="w-full py-4 rounded-xl font-bold bg-bg-secondary text-text-secondary cursor-not-allowed border border-border"
          >
            {user?.plan === 'FREE' || user?.plan === 'TRIAL' ? 'Current Plan' : 'Your Default Plan'}
          </button>
        </div>

        {/* Pro Plan */}
        <div className="card bg-surface border-2 border-primary p-8 rounded-3xl shadow-2xl shadow-primary/20 flex flex-col relative overflow-hidden group transform md:-translate-y-4 hover:-translate-y-6 transition-transform duration-300">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <Zap className="w-32 h-32 text-primary" />
          </div>
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-primary to-indigo-500" />
          
          <div className="relative z-10 flex-1">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-2xl font-bold text-text-primary">Pro</h3>
              <span className="badge badge-blue font-bold px-3 py-1">Most Popular</span>
            </div>
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-4xl font-extrabold text-text-primary">₹299</span>
              <span className="text-text-muted font-bold">/ month</span>
            </div>
            <p className="text-sm text-text-muted font-medium mb-8">
              Everything you need to automate your job search and get hired faster.
            </p>

            <ul className="space-y-4 mb-8">
              {[
                "Jobs sent directly to your account",
                "150 job applications / month",
                "5 Telegram channels monitored",
                "Auto-generated emails",
                "Chrome autofill extension"
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-3 text-sm font-bold text-text-primary">
                  <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 text-white" />
                  </div>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <button 
            onClick={() => handleUpgrade('PRO')}
            disabled={loading || user?.plan === 'PRO'}
            className="w-full py-4 rounded-xl font-bold bg-primary text-white hover:bg-primary-hover shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : user?.plan === 'PRO' ? (
              'Current Plan'
            ) : (
              'Upgrade to Pro'
            )}
          </button>
        </div>

        {/* Power Plan */}
        <div className="card bg-[#111827] border border-gray-800 p-8 rounded-3xl shadow-xl flex flex-col relative overflow-hidden group hover:shadow-2xl hover:shadow-orange-500/10 transition-all duration-300">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <Crown className="w-32 h-32 text-amber-500" />
          </div>
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-400 to-orange-500" />
          
          <div className="relative z-10 flex-1">
            <h3 className="text-2xl font-bold text-white mb-2">Power</h3>
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-4xl font-extrabold text-white">₹999</span>
              <span className="text-gray-400 font-bold">/ month</span>
            </div>
            <p className="text-sm text-gray-400 font-medium mb-8">
              The ultimate power-user experience. No limits, pure automation.
            </p>

            <ul className="space-y-4 mb-8">
              {[
                "Jobs sent directly to your account",
                "Unlimited job applications",
                "Unlimited Telegram channels",
                "Auto-generated emails",
                "Chrome autofill extension",
                "Priority queue processing"
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-3 text-sm font-bold text-gray-300">
                  <div className="w-5 h-5 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0 border border-amber-500/30">
                    <Check className="w-3 h-3 text-amber-500" />
                  </div>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <button 
            onClick={() => handleUpgrade('POWER')}
            disabled={loading || user?.plan === 'POWER'}
            className="w-full py-4 rounded-xl font-bold bg-gradient-to-r from-amber-500 to-orange-600 text-white hover:from-amber-400 hover:to-orange-500 shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 border border-orange-400/50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : user?.plan === 'POWER' ? (
              'Current Plan'
            ) : (
              'Upgrade to Power'
            )}
          </button>
        </div>
      </div>

      {/* Feature Comparison Table */}
      <div className="mt-32 max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-text-primary tracking-tight">Compare Plans</h2>
          <p className="text-text-muted mt-2 font-medium">Find the perfect set of features for your job search.</p>
        </div>

        <div className="card bg-white border border-border rounded-3xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-bg-secondary border-b border-border">
                  <th className="p-6 text-sm font-bold text-text-primary w-1/3">Features</th>
                  <th className="p-6 text-center text-sm font-bold text-text-primary w-1/5">Free</th>
                  <th className="p-6 text-center text-sm font-bold text-primary w-1/5 bg-primary/5">Pro</th>
                  <th className="p-6 text-center text-sm font-bold text-amber-600 w-1/5 bg-amber-500/5">Power</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {/* Core Features */}
                <tr className="bg-gray-50/50">
                  <td colSpan={4} className="p-4 text-xs font-bold text-text-muted uppercase tracking-widest">Core Capabilities</td>
                </tr>
                <tr className="hover:bg-bg-secondary transition-colors">
                  <td className="p-6 text-sm font-medium text-text-secondary flex items-center gap-2">
                    Monthly Applications
                    <Info className="w-3.5 h-3.5 text-text-placeholder" />
                  </td>
                  <td className="p-6 text-center text-sm font-bold text-text-primary">5</td>
                  <td className="p-6 text-center text-sm font-bold text-primary bg-primary/5">150</td>
                  <td className="p-6 text-center text-sm font-bold text-amber-600 bg-amber-500/5">Unlimited</td>
                </tr>
                <tr className="hover:bg-bg-secondary transition-colors">
                  <td className="p-6 text-sm font-medium text-text-secondary">Telegram Channels</td>
                  <td className="p-6 text-center text-sm font-bold text-text-primary">1</td>
                  <td className="p-6 text-center text-sm font-bold text-primary bg-primary/5">5</td>
                  <td className="p-6 text-center text-sm font-bold text-amber-600 bg-amber-500/5">Unlimited</td>
                </tr>
                <tr className="hover:bg-bg-secondary transition-colors">
                  <td className="p-6 text-sm font-medium text-text-secondary">Auto-Generated Emails</td>
                  <td className="p-6 text-center"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                  <td className="p-6 text-center bg-primary/5"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                  <td className="p-6 text-center bg-amber-500/5"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                </tr>

                {/* Automation */}
                <tr className="bg-gray-50/50">
                  <td colSpan={4} className="p-4 text-xs font-bold text-text-muted uppercase tracking-widest">Automation & Tools</td>
                </tr>
                <tr className="hover:bg-bg-secondary transition-colors">
                  <td className="p-6 text-sm font-medium text-text-secondary">Jobs Sent Directly To You</td>
                  <td className="p-6 text-center"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                  <td className="p-6 text-center bg-primary/5"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                  <td className="p-6 text-center bg-amber-500/5"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                </tr>
                <tr className="hover:bg-bg-secondary transition-colors">
                  <td className="p-6 text-sm font-medium text-text-secondary">Chrome Extension</td>
                  <td className="p-6 text-center"><X className="w-5 h-5 text-text-placeholder mx-auto" /></td>
                  <td className="p-6 text-center bg-primary/5"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                  <td className="p-6 text-center bg-amber-500/5"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                </tr>
                <tr className="hover:bg-bg-secondary transition-colors">
                  <td className="p-6 text-sm font-medium text-text-secondary">Priority Queue Processing</td>
                  <td className="p-6 text-center"><X className="w-5 h-5 text-text-placeholder mx-auto" /></td>
                  <td className="p-6 text-center bg-primary/5"><X className="w-5 h-5 text-text-placeholder mx-auto" /></td>
                  <td className="p-6 text-center bg-amber-500/5"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                </tr>

                {/* Support */}
                <tr className="bg-gray-50/50">
                  <td colSpan={4} className="p-4 text-xs font-bold text-text-muted uppercase tracking-widest">Support & Perks</td>
                </tr>
                <tr className="hover:bg-bg-secondary transition-colors">
                  <td className="p-6 text-sm font-medium text-text-secondary">Daily Job Delivery</td>
                  <td className="p-6 text-center"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                  <td className="p-6 text-center bg-primary/5"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                  <td className="p-6 text-center bg-amber-500/5"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                </tr>
                <tr className="hover:bg-bg-secondary transition-colors">
                  <td className="p-6 text-sm font-medium text-text-secondary">Dedicated Support</td>
                  <td className="p-6 text-center"><X className="w-5 h-5 text-text-placeholder mx-auto" /></td>
                  <td className="p-6 text-center bg-primary/5"><X className="w-5 h-5 text-text-placeholder mx-auto" /></td>
                  <td className="p-6 text-center bg-amber-500/5"><CheckCircle2 className="w-5 h-5 text-success mx-auto" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
