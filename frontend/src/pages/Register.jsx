import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(name, email, password);
      navigate('/setup');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F8FC] flex items-center justify-center p-4">
      <div className="w-full max-w-md card-pastel p-8 bg-[#FFFFFF]">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#8DB9E8] flex items-center justify-center text-white font-bold">
            LS
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#26354A]">Create your account</h1>
            <p className="text-xs text-[#26354A]/60">Start your Monday–Friday adaptive routine</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Morgan"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/50 focus:outline-none focus:border-[#8DB9E8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/50 focus:outline-none focus:border-[#8DB9E8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Password (min 6 characters)</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6F1] bg-[#F3F8FC]/50 focus:outline-none focus:border-[#8DB9E8]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#8DB9E8] hover:bg-[#7AAAE0] text-white font-semibold transition-colors disabled:opacity-60"
          >
            {loading ? 'Creating account...' : 'Register & Continue'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#26354A]/70">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#26354A] underline decoration-[#8DB9E8]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
