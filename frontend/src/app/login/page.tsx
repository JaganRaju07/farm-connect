'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Sprout, ArrowRight, Loader2, Tractor } from 'lucide-react';
import Button from '@/components/common/button';

type Step = 'phone' | 'otp';

function ConsumerLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/marketplace';
  const { login } = useAuth();
  const { success, error: toastError } = useToast();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [demoOtpError, setDemoOtpError] = useState<string | null>(null);
  
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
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

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError('Enter a valid 10-digit Indian mobile number');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/auth/send-otp`, {
        phone,
        userType: 'consumer',
        action: 'login'
      });

      setStep('otp');
      startResendTimer();
      success('Verification code sent successfully');
      fetchDemoOtp(phone);
    } catch (err: any) {
      const msg = err.response?.data?.error?.message || '';
      if (msg.toLowerCase().includes('not found') || msg.toLowerCase().includes('register')) {
        setError('Phone number not registered. Please create an account first.');
      } else {
        setError(msg || 'We couldn’t send a code. Check the number and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ─── Step 2: Verify OTP ──────────────────────────────────────────────────────
  const handleVerifyOTP = async (otpString: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/verify-otp`, {
        phone,
        otp: otpString,
        userType: 'consumer'
      });

      const { token, user, requiresProfileCompletion } = res.data.data;
      login(token, user, 'consumer');
      success('Successfully logged in');

      if (requiresProfileCompletion) {
        router.push('/complete-profile');
      } else {
        router.push(redirectTo);
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'That code wasn’t accepted. Check it and try again.');
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
      setLoading(false);
    }
  };

  // ─── OTP Input Handlers ──────────────────────────────────────────────────────
  const handleOtpChange = (index: number, value: string) => {
    if (value && !/^\d$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
    if (newOtp.every(d => d) && index === 5) handleVerifyOTP(newOtp.join(''));
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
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
      await axios.post(`${API}/auth/send-otp`, { phone, userType: 'consumer', action: 'login' });
      startResendTimer();
      success('Verification code resent');
      fetchDemoOtp(phone);
    } catch {
      setError('We couldn’t resend the code. Wait a moment, then try again.');
    }
  };

  useEffect(() => {
    if (step === 'otp') {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  return (
    <div className="min-h-screen bg-background px-4 py-8 font-sans sm:px-6 sm:py-12">
      <main className="mx-auto w-full max-w-md">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
          <Sprout className="h-6 w-6 text-primary-700 dark:text-primary-400" aria-hidden="true" />
          <span className="font-display text-xl font-bold">Farm Connect</span>
        </Link>
        <section className="card mt-8 p-5 sm:p-8">
        <div className="w-full">
          <div className="mb-10">
            <h2 className="font-display text-3xl font-extrabold text-foreground mb-3 tracking-tight">
              {step === 'phone' ? 'Welcome back' : 'Check your phone'}
            </h2>
            <p className="text-foreground-secondary text-base">
              {step === 'phone'
                ? 'Enter your phone number to sign in.'
                : `We sent a 6-digit verification code to ${phone}.`}
            </p>
          </div>

          <>
            {/* ── Phone Step ── */}
            {step === 'phone' && (
              <form
                onSubmit={handleSendOTP} 
                className="space-y-5"
              >
                <div className="space-y-2">
                  <label htmlFor="login-phone" className="text-sm font-semibold text-foreground-secondary">Mobile number</label>
                  <div className="relative flex flex-row items-center bg-surface border border-border-default rounded-xl overflow-hidden focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20 transition-all shadow-sm">
                    <div className="flex min-h-11 shrink-0 items-center justify-center bg-surface-muted px-4 border-r border-border-subtle">
                      <span className="text-foreground-secondary font-semibold">+91</span>
                    </div>
                    <input
                      id="login-phone"
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="98765 43210"
                      className="min-h-11 w-full bg-transparent px-4 font-medium tracking-wide text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      disabled={loading}
                      autoFocus
                    />
                  </div>
                </div>

                {error && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950 dark:text-red-200">
                    {error}
                    {error.includes('account') && (
                      <Link href="/register" className="mt-1 inline-flex min-h-11 items-center rounded font-bold underline underline-offset-2 transition-colors hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:text-red-300">
                        Create an account
                      </Link>
                    )}
                  </div>
                )}

                <Button 
                  type="submit" 
                  disabled={phone.length !== 10 || loading} 
                  isLoading={loading}
                  loadingText="Sending code..."
                  fullWidth 
                  size="lg"
                  className="mt-4 min-h-11 border border-control-boundary dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900"
                >
                  Continue
                </Button>
              </form>
            )}

            {/* ── OTP Step ── */}
            {step === 'otp' && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <p id="login-otp-label" className="text-sm font-semibold text-foreground-secondary">Verification code</p>
                  <div role="group" aria-labelledby="login-otp-label" className="flex justify-between gap-2" onPaste={handleOtpPaste}>
                    {otp.map((digit, i) => (
                      <input
                        key={i}
                        ref={el => { otpRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        aria-label={`Digit ${i + 1} of 6`}
                        value={digit}
                        onChange={e => handleOtpChange(i, e.target.value)}
                        onKeyDown={e => handleOtpKeyDown(i, e)}
                        disabled={loading}
                        className={`h-12 min-w-0 flex-1 rounded-lg border bg-surface text-center text-xl font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:bg-surface
                          ${digit ? 'border-primary-600 ring-1 ring-primary-600' : 'border-control-boundary hover:border-primary-500'}`}
                      />
                    ))}
                  </div>
                </div>

                {error && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950 dark:text-red-200">
                    {error}
                  </div>
                )}

                {process.env.NEXT_PUBLIC_OTP_DEMO_MODE === 'true' && (demoOtp || demoOtpError) && (
                  <div className="mt-4 rounded-xl border border-border-subtle bg-surface-muted p-4">
                    <p className="text-sm font-semibold text-foreground">Development OTP</p>
                    {demoOtp ? (
                      <p className="my-1 text-2xl font-bold tracking-widest text-foreground">{demoOtp}</p>
                    ) : (
                      <p className="mt-1 text-sm text-red-700 dark:text-red-300">{demoOtpError}</p>
                    )}
                    <p className="text-xs text-foreground-secondary">Demo mode — SMS delivery disabled</p>
                  </div>
                )}

                <div className="flex items-center justify-between mt-8 pt-4 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => { setStep('phone'); setOtp(['', '', '', '', '', '']); setError(''); }}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-foreground-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" />
                    Edit number
                  </button>

                  {resendTimer > 0 ? (
                    <span className="rounded-md border border-border-subtle bg-surface-muted px-3 py-1.5 text-sm font-medium text-foreground-muted">
                      Resend in {resendTimer}s
                    </span>
                  ) : (
                    <button type="button" onClick={handleResend} className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-bold text-primary-700 transition-colors hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400 dark:hover:text-primary-300">
                      Resend code
                    </button>
                  )}
                </div>
              </div>
            )}
          </>

          {step === 'phone' && (
            <div className="mt-8 space-y-3 border-t border-border-subtle pt-6">
              <p className="text-sm text-foreground-muted">
                Don't have an account?{' '}
                <Link href="/register" className="inline-flex min-h-11 items-center rounded px-1 font-bold text-primary-700 transition-colors hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400 dark:hover:text-primary-300">
                  Sign up
                </Link>
              </p>
              <div>
                <Link href="/farmer/login" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-control-boundary bg-surface px-4 text-sm font-semibold text-foreground-secondary transition-colors hover:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                  <Tractor className="w-4 h-4" aria-hidden="true" /> Go to Farmer Portal
                </Link>
              </div>
            </div>
          )}

        </div>
        </section>
      </main>
    </div>
  );
}

export default function ConsumerLoginPage() {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading sign-in" className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary-600" aria-hidden="true" /></div>}>
      <ConsumerLoginContent />
    </Suspense>
  );
}
