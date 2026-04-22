import React, { useState } from "react";
import { ShieldAlert, User, Lock, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { firebaseService } from "../../services/apiService";

interface LoginProps {
  onLogin: (user: any) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [seedLoading, setSeedLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await firebaseService.login(username, password);
      if (result.success) {
        onLogin(result.user);
      } else {
        setError(result.message || "Invalid credentials");
      }
    } catch (err) {
      setError("Connection error");
    } finally {
      setLoading(false);
    }
  };

  const handleAppleAuth = () => {
    setError("Apple Sign-In is not configured for this domain.");
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    const result = await firebaseService.loginWithGoogle();
    if (result.success) {
      onLogin(result.user);
    } else {
      setError(result.message || "Google auth failed");
    }
    setLoading(false);
  };

  const handleSeedData = async () => {
    setSeedLoading(true);
    setError("");
    try {
      const res = await firebaseService.seedData();
      if (res.success) {
        alert(res.message);
      }
    } catch (err) {
      setError("Seed error");
    } finally {
      setSeedLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] p-4 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0">
        <span className="text-[15vw] font-extrabold text-[#005f73]/5 rotate-[-15deg] whitespace-nowrap select-none">
          Carebridge+
        </span>
      </div>

      <div className="bg-white p-10 rounded-3xl shadow-2xl w-full max-w-md relative z-10 border border-gray-100">
        <div className="text-center mb-10">
          <div className="bg-linear-to-r from-[#005f73] to-[#0a9396] text-white w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-[#005f73]/20">
            <ShieldAlert size={32} />
          </div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight italic">
            Carebridge<span className="text-[#99CC00]">+</span>
          </h1>
          <p className="text-gray-400 font-bold text-xs uppercase tracking-widest mt-2">Health Data Management</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-500 p-4 rounded-2xl text-sm font-bold border border-red-100 mb-6 animate-pulse">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="USERNAME"
              className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-[#005f73]/20 outline-hidden transition-all"
              value={username}
              onChange={(e) => setUsername(e.target.value.toUpperCase())}
              required
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="password"
              placeholder="PASSWORD"
              className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-[#005f73]/20 outline-hidden transition-all"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-linear-to-r from-[#005f73] to-[#0a9396] text-white font-extrabold py-4 rounded-2xl shadow-lg hover:opacity-90 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
          >
            {loading ? "AUTHENTICATING..." : "LOGIN TO DASHBOARD"}
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </form>

        <div className="mt-8 pt-8 border-t border-gray-50 flex flex-col items-center gap-4">
          <div className="grid grid-cols-2 gap-3 w-full">
            <button 
              onClick={handleAppleAuth}
              className="flex items-center justify-center gap-2 py-3 px-4 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all shadow-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path d="M17.05 20.28c-.96.95-2.05 1.72-3.23 1.72-1.15 0-1.61-.72-2.98-.72-1.37 0-1.89.7-2.98.7-1.14 0-2.31-.83-3.26-1.74-2.02-1.92-3.48-5.41-3.48-8.21 0-4.43 2.87-6.75 5.6-6.75 1.45 0 2.62.9 3.51.9.89 0 2.21-.92 3.82-.92 1.63 0 3.09.83 4.02 2.22-3.32 1.57-2.77 6.47.53 7.82-.87 2.13-2.08 4.04-3.03 4.98zM12.03 5.48c-.08-2.61 2.14-4.82 4.61-4.88.24 2.69-2.32 5.09-4.61 4.88z"/>
              </svg>
              <span className="text-[10px] font-black text-gray-700 uppercase tracking-tighter">Apple</span>
            </button>
            <button 
              onClick={handleGoogleAuth}
              className="flex items-center justify-center gap-2 py-3 px-4 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all shadow-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-1 .67-2.28 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              <span className="text-[10px] font-black text-gray-700 uppercase tracking-tighter">Google</span>
            </button>
          </div>

          <p className="text-gray-400 font-bold text-xs">
            Don't have an account? <Link to="/register" className="text-[#0a9396] hover:underline">Register now</Link>
          </p>

          <button 
            type="button"
            onClick={handleSeedData}
            disabled={seedLoading}
            className="text-[10px] font-black text-blue-500 uppercase tracking-widest hover:text-blue-600 disabled:opacity-50"
          >
            {seedLoading ? "SEEDING DATA..." : "[ Seed System Data ]"}
          </button>
        </div>
      </div>
    </div>
  );
}
