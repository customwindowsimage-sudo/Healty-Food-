import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Leaf, Lock } from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../utils/foodLogic.ts';

interface LoginScreenProps {
  needsSetup: boolean;
  defaultUsername: string;
  loadingStatus: boolean;
  onLogin: (username: string, password: string) => Promise<void>;
  onSetup: (username: string, password: string) => Promise<void>;
}

export function LoginScreen({
  needsSetup,
  defaultUsername,
  loadingStatus,
  onLogin,
  onSetup,
}: LoginScreenProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState(false);

  const accountName = (defaultUsername || 'admin').trim() || 'admin';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!password) {
      setError('Please enter your admin password.');
      return;
    }

    if (needsSetup && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (needsSetup) {
        await onSetup(accountName, password);
      } else {
        await onLogin(accountName, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#EBF0ED] text-[#111C17] flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-[#F8FAF9] sm:border-x sm:border-[#DDE5E0] flex flex-col">
        <div className="relative h-52 overflow-hidden bg-[#E9F0EC] shrink-0">
          {!bannerError ? (
            <img
              src={HERO_BANNER_IMAGE}
              alt="Fresh leafy greens, seasonal fruits, almonds, and golden millet grains"
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#E7F2EC] to-[#D4E6DC]">
              <Leaf className="w-16 h-16 text-[#156144]" aria-hidden="true" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1E16]/80 via-[#0D1E16]/30 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 text-white">
            <p className="text-xs font-medium tracking-wide text-white/85 mb-1">
              Daily Nutrition Planner
            </p>
            <h1 className="font-display text-2xl font-semibold leading-tight text-balance">
              Healthy Food Chooser
            </h1>
          </div>
        </div>

        <main className="flex-1 flex items-start justify-center px-4 py-5">
          <div className="w-full bg-white border border-[#E4EAE6] rounded-3xl p-5 shadow-xs">
            <div className="mb-5">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#116A24] mb-2">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{needsSetup ? 'Admin Access Setup' : 'Admin Sign In'}</span>
                </span>
                <span className="text-[#4F6359]">Account: {accountName}</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#111C17] text-balance">
                {needsSetup ? 'Enter admin password' : 'Welcome back'}
              </h2>
              <p className="mt-1.5 text-sm text-[#4F6359]">
                {needsSetup
                  ? 'Enter your admin password once to unlock and save your Healthy Food Chooser database.'
                  : 'Enter your admin password to open your daily food choices and meal plan.'}
              </p>
            </div>

            {loadingStatus ? (
              <div className="py-8 text-center text-sm text-[#4F6359]">
                Checking workspace status...
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-[#1F3129] mb-1.5"
                  >
                    Admin Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={needsSetup ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter admin password"
                      className="w-full min-h-[48px] pl-4 pr-12 py-3 rounded-xl bg-[#F8FAF9] border border-[#D4DFD9] text-[#111C17] text-base placeholder:text-[#7B8E85] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24] focus:border-[#116A24] transition-colors"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#4F6359] hover:text-[#111C17] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116A24]"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Eye className="w-5 h-5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#116A24] hover:bg-[#0D561D] disabled:opacity-60 text-white font-semibold text-base transition-colors active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#116A24]"
                >
                  {submitting
                    ? 'Signing In...'
                    : needsSetup
                      ? 'Unlock & Sign In'
                      : 'Sign In'}
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

