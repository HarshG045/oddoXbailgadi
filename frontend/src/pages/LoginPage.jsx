import { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import * as authApi from '../api/authApi';
import { useAuthStore } from '../store/authStore';
import '../styles/Login.css';

function postLoginPath() {
  return '/';
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [videoVisible, setVideoVisible] = useState(true);
  const [heroImageOk, setHeroImageOk] = useState(true);

  const onVideoErr = useCallback(() => setVideoVisible(false), []);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Email is required';
    if (!password) nextErrors.password = 'Password is required';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      const { token, user } = await authApi.login(email.trim(), password);
      setAuth(user, token);
      toast.success('Welcome back');
      navigate(postLoginPath());
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Login failed';
      setErrors({ form: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container login-container--ambient">
      {videoVisible && (
        <video
          className="login-bg-video"
          autoPlay
          muted
          loop
          playsInline
          onError={onVideoErr}
        >
          <source src="/12676946_3840_2160_30fps.mp4" type="video/mp4" />
        </video>
      )}
      <div className="login-bg-overlay" />

      <div className="login-split">
        <div className="login-form-panel">
          <div className="logo-container">
            <div className="logo-box">
              <img
                src="/ChatGPT Image Mar 29, 2026, 12_58_31 PM.png"
                alt="Reimbursement Manager logo"
                width="36"
                height="36"
                style={{ objectFit: 'contain' }}
              />
            </div>
          </div>

          <div className="header-text">
            <h1>Reimbursement Manager</h1>
            <p>Sign in to your account to continue</p>
          </div>

          <form onSubmit={onSubmit}>
            {errors.form && (
              <div className="demo-info" style={{ marginBottom: 12, borderColor: 'var(--error)' }}>
                <p style={{ color: 'var(--error)', fontSize: 12 }}>{errors.form}</p>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">Email</label>
              <div className={`input-wrapper ${errors.email ? 'error' : ''}`}>
                <Mail className="input-icon left" />
                <input
                  id="email"
                  type="email"
                  className="form-input"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  autoComplete="username"
                />
              </div>
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className={`input-wrapper ${errors.password ? 'error' : ''}`}>
                <Lock className="input-icon left" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-icon right"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {errors.password && <span className="error-text">{errors.password}</span>}
            </div>

            <div className="options-row">
              <label className="checkbox-label" htmlFor="remember">
                <input id="remember" type="checkbox" className="checkbox-input" />
                Remember me
              </label>
              <span className="forgot-link" style={{ opacity: 0.5, cursor: 'not-allowed' }}>
                Forgot password?
              </span>
            </div>

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? <div className="spinner" /> : 'Sign in'}
            </button>
          </form>

          <div className="footer-text">
            Need a company workspace?
            <Link to="/signup" className="footer-link">
              Create account
            </Link>
          </div>
        </div>

        <div
          className={`login-image-panel ${!heroImageOk ? 'login-image-panel--gradient' : ''}`}
          aria-hidden
        >
          {heroImageOk ? (
            <img
              src="/Gemini_Generated_Image_z6u45z6u45z6u45z.png"
              alt=""
              onError={() => setHeroImageOk(false)}
            />
          ) : (
            <p className="login-art-caption">Track expenses, approvals, and payouts in one place.</p>
          )}
        </div>
      </div>
    </div>
  );
}
