import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { fetchApi } from "@/lib/api";
import { Shield, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  component: LoginScreen,
});

function LoginScreen() {
  const navigate = useNavigate();
  const { login, devLogin } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);
  const [phone, setPhone] = useState("+919876543210");
  const [otp, setOtp] = useState("123456");
  const [loading, setLoading] = useState(false);

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetchApi("/auth/request-otp", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      setStep(2);
      toast.success("OTP sent successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to request OTP");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(phone, otp);
      navigate({ to: "/" });
      toast.success("Logged in securely");
    } catch (error: any) {
      toast.error(error.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleDevLogin = async () => {
    setLoading(true);
    try {
      await devLogin();
      navigate({ to: "/" });
      toast.success("Logged in via Developer Mode");
    } catch (error: any) {
      toast.error(error.message || "Dev Login failed");
    } finally {
      setLoading(false);
    }
  };

  const isDevLoginEnabled = import.meta.env.VITE_DEV_LOGIN_ENABLED === "true";

  return (
    <div className="min-h-screen bg-suzhi-950 flex flex-col items-center justify-center p-6 font-outfit text-white">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-suzhi-800/50 mb-8 mx-auto border border-suzhi-700">
          <Shield className="w-8 h-8 text-suzhi-400" />
        </div>

        <h1 className="text-3xl font-bold text-center mb-2">Suzhi Pay</h1>
        <p className="text-suzhi-400 text-center mb-8">Secure Ecosystem Wallet</p>

        {step === 1 ? (
          <div className="space-y-4">
            <form onSubmit={requestOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-suzhi-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-suzhi-900 border border-suzhi-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-suzhi-500 transition-colors"
                  placeholder="+91 98000 00000"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-suzhi-500 hover:bg-suzhi-400 text-white rounded-xl py-3 font-medium flex items-center justify-center transition-colors disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Continue <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </button>
            </form>

            {isDevLoginEnabled && (
              <button
                onClick={handleDevLogin}
                disabled={loading}
                className="w-full bg-suzhi-800 hover:bg-suzhi-700 text-suzhi-200 border border-suzhi-600 rounded-xl py-3 font-medium flex items-center justify-center transition-colors disabled:opacity-50 mt-4"
              >
                Bypass Login (Developer Mode)
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={verifyOtp} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-suzhi-300 mb-1">
                Enter 6-Digit OTP
              </label>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                className="w-full bg-suzhi-900 border border-suzhi-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-suzhi-500 text-center tracking-widest text-xl transition-colors"
                placeholder="••••••"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-suzhi-500 hover:bg-suzhi-400 text-white rounded-xl py-3 font-medium flex items-center justify-center transition-colors disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify & Login"}
            </button>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-full text-suzhi-400 hover:text-white text-sm py-2"
            >
              Back
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
