'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { Sprout, Loader2 } from 'lucide-react';
import Button from '@/components/ui/button';
import Input from '@/components/ui/Input';

type Step = 'details' | 'otp';

export default function FarmerRegisterPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [step, setStep] = useState<Step>('details');
  const [formData, setFormData] = useState({ name: '', phone: '' });
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [demoOtpError, setDemoOtpError] = useState<string | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

  const fetchDemoOtp = async (phoneNumber: string) => {
    if (process.env.NEXT_PUBLIC_OTP_DEMO_MODE === 'true') {
      const demoSecret = process.env.NEXT_PUBLIC_OTP_DEMO_SECRET;
      if (demoSecret) {
        try {
          const demoRes = await axios.get(`${API}/auth/demo-otp/${phoneNumber}`, {
            headers: { 'x-demo-secret': demoSecret }
          });
          if (demoRes.data?.data?.otp_code) {
            setDemoOtp(demoRes.data.data.otp_code);
            setDemoOtpError(null);
          }
        } catch (demoErr) {
          setDemoOtpError('Development OTP unavailable. Check demo configuration.');
        }
      } else {
        setDemoOtpError('Development OTP unavailable. Missing demo secret.');
      }
    }
  };

  // ─── Step 1: Send OTP ───────────────────────────────────────────────────────
  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.name.trim().length < 2) {
      setError('Please enter a valid name');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(formData.phone)) {
      setError('Enter a valid 10-digit Indian mobile number');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/auth/send-otp`, {
        phone: formData.phone,
        userType: 'farmer',
        action: 'register'
      });
      setStep('otp');
      startResendTimer();
      fetchDemoOtp(formData.phone);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to send OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  // ─── Step 2: Verify OTP & Complete Registration ──────────────────────────────
  const handleVerifyOTP = async (otpString: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/verify-otp`, {
        phone: formData.phone,
        otp: otpString,
        userType: 'farmer',
        name: formData.name
      });

      const { token, user } = res.data.data;
      login(token, user, 'farmer');
      router.push('/complete-profile');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Invalid OTP. Try again.');
      setOtp(['', '', '', '', '', '']);
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value && !/^\d$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 5) document.getElementById(`otp-${index + 1}`)?.focus();
    if (newOtp.every(d => d) && index === 5) handleVerifyOTP(newOtp.join(''));
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      handleVerifyOTP(pasted);
    }
  };

  const startResendTimer = () => {
    setResendTimer(60);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setResendTimer(prev => {
        if (prev <= 1) { 
          if (timerRef.current) clearInterval(timerRef.current);
          return 0; 
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleResend = async () => {
    setError('');
    setDemoOtp(null);
    setDemoOtpError(null);
    try {
      await axios.post(`${API}/auth/send-otp`, { phone: formData.phone, userType: 'farmer', action: 'register' });
      startResendTimer();
      fetchDemoOtp(formData.phone);
    } catch {
      setError('Could not resend the code. Check your connection and try again.');
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row items-stretch bg-background p-0 font-sans transition-colors duration-200">
      
      <aside className="hidden w-2/5 flex-col justify-between bg-primary-950 p-10 text-white lg:flex">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300">
          <Sprout className="h-7 w-7 text-accent-300" aria-hidden="true" />
          <span className="font-display text-xl font-bold">Farm Connect</span>
        </Link>
        <div className="max-w-sm">
          <p className="mb-3 text-sm font-medium text-primary-200">Farmer account</p>
          <h1 className="font-display text-3xl font-bold leading-tight">Manage your listings and incoming orders.</h1>
          <p className="mt-4 leading-relaxed text-primary-200">Add your farm details after registering, then manage your products and orders.</p>
        </div>
        <span className="text-sm text-primary-200">Create an account with your phone number.</span>
      </aside>

      {/* ── Right Side: Auth Form ── */}
      <div className="flex-1 flex flex-col relative bg-surface backdrop-blur-xl transition-colors duration-200">
        <div className="lg:hidden sticky top-0 z-50 w-full bg-surface px-4 py-3 border-b border-border-subtle flex items-center">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
            <Sprout className="w-6 h-6 text-primary-600 dark:text-primary-500" aria-hidden="true" />
            <span className="text-lg font-bold text-foreground font-display">Farm Connect</span>
          </Link>
        </div>

        <div className="flex-1 flex flex-col justify-center px-4 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-sm mx-auto">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-2">
              {step === 'details' ? 'Register as a farmer' : 'Check your phone'}
            </h2>
            <p className="text-foreground-secondary text-sm">
              {step === 'details'
                ? 'Enter your name and phone number to get started.'
                : `We sent a 6-digit verification code to ${formData.phone}.`}
            </p>
          </div>

          {/* ── Details Step ── */}
          {step === 'details' && (
            <form onSubmit={handleSendOTP} className="space-y-5 animate-enter">
              <div className="space-y-2">
                <Input
                  label="Full Name"
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Farmer Name"
                  disabled={loading}
                  autoFocus
                  className="min-h-11 border-control-boundary"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="farmer-register-phone" className="text-sm font-medium text-foreground-secondary">Mobile number</label>
                <div className="relative flex flex-row items-center overflow-hidden rounded-xl border border-control-boundary bg-surface focus-within:ring-2 focus-within:ring-primary-500/20">
                  <div className="flex min-h-11 shrink-0 items-center justify-center border-r border-border-subtle bg-surface-muted px-4">
                    <span className="text-foreground-secondary font-semibold">+91</span>
                  </div>
                  <input
                    id="farmer-register-phone"
                    type="tel"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    placeholder="9876543210"
                    className="min-h-11 w-full bg-transparent px-4 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    disabled={loading}
                    aria-label="10-digit mobile number"
                  />
                </div>
              </div>

              {error && (
                <div role="alert" className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-lg text-sm text-red-800 dark:text-red-200 animate-enter">
                  {error}
                  {error.includes('already registered') && (
                    <Link href="/farmer/login" className="mt-1 inline-flex min-h-11 items-center rounded font-semibold underline underline-offset-2 transition-colors hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:text-red-300">
                      Log in instead
                    </Link>
                  )}
                </div>
              )}

              <Button
                type="submit"
                disabled={formData.phone.length !== 10 || formData.name.trim().length < 2 || loading}
                isLoading={loading}
                loadingText="Sending code..."
                variant="primary"
                className="min-h-11 w-full border border-control-boundary dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900"
              >
                Continue
              </Button>
            </form>
          )}

          {/* ── OTP Step ── */}
          {step === 'otp' && (
            <div className="space-y-6 animate-enter">
              <div className="space-y-2">
                <p id="farmer-register-otp-label" className="text-sm font-medium text-foreground-secondary">Verification code</p>
                <div role="group" aria-labelledby="farmer-register-otp-label" className="flex gap-2 justify-between" onPaste={handleOtpPaste}>
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      id={`otp-${i}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={e => handleOtpChange(i, e.target.value)}
                      onKeyDown={e => handleOtpKeyDown(i, e)}
                      disabled={loading}
                      className="h-14 min-w-0 w-12 flex-1 rounded-lg border border-control-boundary bg-surface text-center text-xl font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:bg-surface"
                      autoFocus={i === 0}
                      aria-label={`OTP digit ${i + 1}`}
                    />
                  ))}
                </div>
              </div>

              {error && (
                <div role="alert" className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-lg text-sm text-red-800 dark:text-red-200 text-center animate-enter">
                  {error}
                </div>
              )}

              {process.env.NEXT_PUBLIC_OTP_DEMO_MODE === 'true' && (demoOtp || demoOtpError) && (
                <div className="mt-4 p-4 bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-xl text-center">
                  <p className="text-sm font-semibold text-primary-700 dark:text-primary-300">Development OTP</p>
                  {demoOtp ? (
                    <p className="text-2xl font-bold tracking-widest text-primary-900 dark:text-primary-100 my-1">{demoOtp}</p>
                  ) : (
                    <p className="text-sm text-red-600 dark:text-red-400 mt-1">{demoOtpError}</p>
                  )}
                  <p className="text-xs text-primary-600/80 dark:text-primary-400/80">Demo mode — SMS delivery disabled</p>
                </div>
              )}

              <div className="flex items-center justify-between mt-6">
                <button
                  onClick={() => { setStep('details'); setOtp(['', '', '', '', '', '']); setError(''); }}
                  className="min-h-11 rounded-lg px-2 text-sm font-medium text-foreground-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  Edit number
                </button>

                {resendTimer > 0 ? (
                  <span className="text-sm text-foreground-muted">
                    Resend in {resendTimer}s
                  </span>
                ) : (
                  <button onClick={handleResend} className="min-h-11 rounded-lg px-2 text-sm font-medium text-primary-700 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400">
                    Resend code
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="mt-8 pt-8 border-t border-border-default">
            <p className="text-sm text-foreground-muted text-center">
              Already have an account?{' '}
              <Link href="/farmer/login" className="inline-flex min-h-11 items-center rounded px-1 text-foreground font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                Sign in
              </Link>
            </p>
          </div>

        </div>
      </div>
      </div>
    </div>
  );
}
