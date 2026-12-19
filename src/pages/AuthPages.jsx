import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../services/api';
import { passwordLogin } from '../services/passwordLogin';
import meowLogo from '../assets/meow-logo.jpg';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError('');
    const err = await passwordLogin(supabase, email, password);
    setLoading(false);
    if (err) setError(err);
    else navigate('/dashboard');
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <form onSubmit={handleSubmit} className="glass-card p-8 space-y-5">
        <div className="text-center space-y-2">
          <img src={meowLogo} alt="MEOW STORE" className="w-16 h-16 rounded-2xl mx-auto border border-[#FF4FA3]/50" />
          <h1 className="font-display text-2xl font-bold">Welcome Back!</h1>
          <p className="text-xs text-[#FFD6EA]/70">Sign in to your MEOW STORE account</p>
        </div>
        {error && <p className="text-xs text-red-300 bg-red-500/15 p-3 rounded-xl">{error}</p>}
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-kawaii" />
        <input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-kawaii" />
        <button type="submit" disabled={loading} className="btn-neon w-full">{loading ? 'Signing in...' : 'Login'}</button>
        <div className="flex justify-between text-xs text-[#FFD6EA]/70">
          <Link to="/forgot-password" className="hover:text-[#FF4FA3]">Forgot Password?</Link>
          <Link to="/register" className="text-[#FF4FA3] font-semibold">Create Account</Link>
        </div>
      </form>
    </div>
  );
}

export function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!supabase) return setError('Supabase Auth is not configured.');
    setLoading(true);
    setError('');
    const { error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin + '/dashboard' },
    });
    setLoading(false);
    if (err) setError(err.message);
    else setMsg('Registration successful! Please check your email to verify your account.');
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <form onSubmit={handleSubmit} className="glass-card p-8 space-y-5">
        <div className="text-center space-y-2">
          <img src={meowLogo} alt="MEOW STORE" className="w-16 h-16 rounded-2xl mx-auto border border-[#FF4FA3]/50" />
          <h1 className="font-display text-2xl font-bold">Join MEOW STORE</h1>
          <p className="text-xs text-[#FFD6EA]/70">Play More, Pay Less!</p>
        </div>
        {error && <p className="text-xs text-red-300 bg-red-500/15 p-3 rounded-xl">{error}</p>}
        {msg && <p className="text-xs text-emerald-300 bg-emerald-500/15 p-3 rounded-xl">{msg}</p>}
        <input type="text" required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-kawaii" />
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-kawaii" />
        <input type="password" required minLength={6} placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="input-kawaii" />
        <button type="submit" disabled={loading} className="btn-neon w-full">{loading ? 'Creating...' : 'Register'}</button>
        <p className="text-center text-xs text-[#FFD6EA]/70">
          Already have an account? <Link to="/login" className="text-[#FF4FA3] font-semibold">Login</Link>
        </p>
      </form>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  async function handleSubmit(e) {
    e.preventDefault();
    if (!supabase) return setMsg('Supabase Auth is not configured.');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setMsg(error ? error.message : 'If this email has an account, check your inbox for the reset link.');
  }
  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <form onSubmit={handleSubmit} className="glass-card p-8 space-y-5">
        <h1 className="font-display text-2xl font-bold text-center">Forgot Password</h1>
        {msg && <p className="text-xs text-[#FF80CE] bg-[#FF4FA3]/15 p-3 rounded-xl">{msg}</p>}
        <input type="email" required placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-kawaii" />
        <button type="submit" className="btn-neon w-full">Send Reset Link</button>
      </form>
    </div>
  );
}

export function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  async function handleSubmit(e) {
    e.preventDefault();
    if (!supabase) return setMsg('Supabase Auth is not configured.');
    const { error } = await supabase.auth.updateUser({ password });
    setMsg(error ? error.message : 'Password updated successfully! You can now log in.');
  }
  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <form onSubmit={handleSubmit} className="glass-card p-8 space-y-5">
        <h1 className="font-display text-2xl font-bold text-center">Reset Password</h1>
        {msg && <p className="text-xs text-[#FF80CE] bg-[#FF4FA3]/15 p-3 rounded-xl">{msg}</p>}
        <input type="password" required minLength={6} placeholder="New Password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-kawaii" />
        <button type="submit" className="btn-neon w-full">Update Password</button>
      </form>
    </div>
  );
}
