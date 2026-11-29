import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, loginDemo } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login({ email, password, rememberMe: true });
      navigate('/family');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginDemo();
      navigate('/family');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setForgotMsg('');
    try {
      const res = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail })
      });
      setForgotMsg(res.message);
    } catch (err) {
      setForgotMsg(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#090909] text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-[#A1A1AA] hover:text-white transition">
            <ArrowLeft className="w-4 h-4" /> Parent Voice Screen
          </Link>
          <span className="text-xs px-2.5 py-1 rounded-full bg-[#181818] border border-[#2B2B2B] text-[#0F9B83]">
            Family Portal
          </span>
        </div>

        <div className="bg-[#181818] border border-[#2B2B2B] rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-semibold text-white">Dawai Saathi</h1>
            <p className="text-sm text-[#A1A1AA] mt-1">
              Your Parents&apos; Health Companion. A Caring Voice, Even When You&apos;re Away.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/40 text-sm text-[#EF4444]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090909] border border-[#2B2B2B] focus:border-[#0F9B83] outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#090909] border border-[#2B2B2B] focus:border-[#0F9B83] outline-none text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-2.5 text-[#A1A1AA] hover:text-white"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end text-xs">
              <button
                type="button"
                onClick={() => setShowForgot((s) => !s)}
                className="text-[#0F9B83] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#0F9B83] hover:bg-[#0d8772] text-white font-medium text-sm transition disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Log In'}
            </button>
          </form>

          {showForgot && (
            <form onSubmit={handleForgot} className="p-3.5 rounded-xl bg-[#101010] border border-[#2B2B2B] space-y-2.5">
              <p className="text-xs font-medium text-white">Reset Password</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="Enter registered email"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#181818] border border-[#2B2B2B] text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-[#181818] border border-[#2B2B2B] text-xs text-white hover:border-[#0F9B83]"
                >
                  Send
                </button>
              </div>
              {forgotMsg && (
                <p className="text-xs text-[#22C55E] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {forgotMsg}
                </p>
              )}
            </form>
          )}

          <div className="border-t border-[#2B2B2B] pt-4 space-y-3">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#101010] hover:bg-[#2B2B2B]/50 border border-[#2B2B2B] text-white font-medium text-sm transition"
            >
              Continue with Demo Account
            </button>

            <p className="text-center text-xs text-[#A1A1AA]">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="text-[#0F9B83] font-medium hover:underline">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    password: ''
  });
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.fullName.trim()) return setError('Name is required.');
    if (!/\S+@\S+\.\S+/.test(form.email)) return setError('Please enter a valid email.');
    if (!form.mobileNumber.trim() || form.mobileNumber.replace(/\D/g, '').length < 10) {
      return setError('Please enter a valid mobile number.');
    }
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');

    setSubmitting(true);
    try {
      await register(form);
      navigate('/family');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090909] text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-[#A1A1AA] hover:text-white transition">
            <ArrowLeft className="w-4 h-4" /> Parent Voice Screen
          </Link>
          <span className="text-xs px-2.5 py-1 rounded-full bg-[#181818] border border-[#2B2B2B] text-[#0F9B83]">
            Sign Up
          </span>
        </div>

        <div className="bg-[#181818] border border-[#2B2B2B] rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-semibold text-white">Create Caregiver Account</h1>
            <p className="text-sm text-[#A1A1AA] mt-1">
              Manage your parents&apos; medicines and monitor voice confirmations.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/40 text-sm text-[#EF4444]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g. Karthik Sundaram"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090909] border border-[#2B2B2B] focus:border-[#0F9B83] outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="karthik@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090909] border border-[#2B2B2B] focus:border-[#0F9B83] outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Mobile Number</label>
              <input
                type="tel"
                value={form.mobileNumber}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                placeholder="+91 98401 23456"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090909] border border-[#2B2B2B] focus:border-[#0F9B83] outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#090909] border border-[#2B2B2B] focus:border-[#0F9B83] outline-none text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-2.5 text-[#A1A1AA] hover:text-white"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#0F9B83] hover:bg-[#0d8772] text-white font-medium text-sm transition disabled:opacity-60"
            >
              {submitting ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>

          <p className="text-center text-xs text-[#A1A1AA]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#0F9B83] font-medium hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
