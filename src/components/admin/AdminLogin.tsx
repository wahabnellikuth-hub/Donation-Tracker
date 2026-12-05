import React, { useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export const AdminLogin: React.FC = () => {
  const { signInAdmin, backendMode } = useApp();
  const [email, setEmail] = useState('admin@chundamannamahallu.org');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signInAdmin(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Authentication failed');
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center p-4 lang-en">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-stone-200 p-7 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-emerald-700"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Public Viewer
          </Link>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
              backendMode === 'firebase'
                ? 'bg-emerald-100 text-emerald-800'
                : backendMode === 'supabase'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
            }`}
          >
            {backendMode === 'firebase'
              ? 'Firebase Connected'
              : backendMode === 'supabase'
                ? 'Supabase Auth'
                : 'Local Demo Mode'}
          </span>
        </div>

        <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center mb-4">
          <Lock className="w-6 h-6" />
        </div>

        <h1 className="text-2xl font-extrabold text-stone-900">Admin Dashboard Login</h1>
        <p className="text-sm text-stone-500 mt-1">
          Chundamanna Mahallu House Construction Fund
        </p>

        {backendMode !== 'supabase' && (
          <div className="mt-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-700" />
              {backendMode === 'firebase'
                ? 'Firebase Realtime Database Linked (donate-live)'
                : 'Local Persistence Mode Active'}
            </p>
            <p>
              Sign in with your Firebase Auth password or committee passcode{' '}
              <code className="px-1.5 py-0.5 rounded bg-amber-200/70 font-bold">2026</code> to
              manage and publish updates.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              {backendMode === 'supabase' ? 'Password' : 'Password or Passcode (2026)'}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={backendMode === 'supabase' ? 'Enter password' : 'Enter 2026'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md transition disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In to Admin'}
          </button>
        </form>
      </div>
    </div>
  );
};
