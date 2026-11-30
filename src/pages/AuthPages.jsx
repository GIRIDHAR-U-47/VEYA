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
    <div className="min-h-screen bg-[#FAF6EE] text-[#1B2838] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A6B82] hover:text-[#0F766E] transition">
            <ArrowLeft className="w-4 h-4" /> Parent Voice Screen
          </Link>
          <span className="text-xs px-3 py-1 rounded-full bg-[#E6F3F0] text-[#0F766E] font-semibold">
            Family Portal
          </span>
        </div>

        <div className="bg-white border border-[#E8DFCF] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div>
            <div className="text-xl font-black tracking-wider text-[#0F766E]">VEYA · Dawai Saathi</div>
            <p className="text-sm text-[#5A6B82] mt-1">
              Your Parents&apos; Health Companion. A Caring Voice, Even When You&apos;re Away.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FDF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#5A6B82] mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] focus:border-[#0F766E] outline-none text-sm text-[#1B2838]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6B82] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] focus:border-[#0F766E] outline-none text-sm text-[#1B2838]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-2.5 text-[#5A6B82] hover:text-[#1B2838]"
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
                className="text-[#0F766E] font-semibold hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5852] text-white font-semibold text-sm transition disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Log In'}
            </button>
          </form>

          {showForgot && (
            <form onSubmit={handleForgot} className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#E8DFCF] space-y-2.5">
              <p className="text-xs font-semibold text-[#1B2838]">Reset Password</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="Enter registered email"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-[#D8CFC0] text-xs text-[#1B2838]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#D8CFC0] text-xs font-semibold text-[#1B2838] hover:border-[#0F766E]"
                >
                  Send
                </button>
              </div>
              {forgotMsg && (
                <p className="text-xs text-[#167A44] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {forgotMsg}
                </p>
              )}
            </form>
          )}

          <div className="border-t border-[#E8DFCF] pt-4 space-y-3">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#E6F3F0] hover:bg-[#d5ebe6] border border-[#B7D7CE] text-[#0F766E] font-semibold text-sm transition cursor-pointer"
            >
              Continue with Demo Account
            </button>

            <p className="text-center text-xs text-[#5A6B82]">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="text-[#0F766E] font-semibold hover:underline">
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
    <div className="min-h-screen bg-[#FAF6EE] text-[#1B2838] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A6B82] hover:text-[#0F766E] transition">
            <ArrowLeft className="w-4 h-4" /> Parent Voice Screen
          </Link>
          <span className="text-xs px-3 py-1 rounded-full bg-[#E6F3F0] text-[#0F766E] font-semibold">
            Sign Up
          </span>
        </div>

        <div className="bg-white border border-[#E8DFCF] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div>
            <h1 className="text-2xl font-bold text-[#1B2838]">Create Caregiver Account</h1>
            <p className="text-sm text-[#5A6B82] mt-1">
              Manage your parents&apos; medicines and monitor voice confirmations.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FDF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#5A6B82] mb-1.5">Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g. Karthik Sundaram"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] focus:border-[#0F766E] outline-none text-sm text-[#1B2838]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6B82] mb-1.5">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="karthik@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] focus:border-[#0F766E] outline-none text-sm text-[#1B2838]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6B82] mb-1.5">Mobile Number</label>
              <input
                type="tel"
                value={form.mobileNumber}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                placeholder="+91 98401 23456"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] focus:border-[#0F766E] outline-none text-sm text-[#1B2838]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5A6B82] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] focus:border-[#0F766E] outline-none text-sm text-[#1B2838]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-2.5 text-[#5A6B82] hover:text-[#1B2838]"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0B5852] text-white font-semibold text-sm transition disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>

          <p className="text-center text-xs text-[#5A6B82]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#0F766E] font-semibold hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
