import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { useAdminAuth } from '../../admin/context/AdminAuthContext';
import { sanitizeAdminRedirectPath } from '../../utils/urlSecurity';
import { focusFirstInvalidField, validateEmail } from '../../utils/validation';

const LOGO_URL =
  'https://firebasestorage.googleapis.com/v0/b/prime-housing-72330.firebasestorage.app/o/logo.png?alt=media&token=1f4ff1d7-9db1-44dd-b7fb-92740bb7b1b7';

type LoginField = 'email' | 'password';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = sanitizeAdminRedirectPath((location.state as { from?: string } | null)?.from);
  const { isAuthorized, loading: authLoading, authError, login } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<LoginField, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const submitLockRef = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'Administrator Sign In — PRIME HOUSING';
    if (!authLoading && isAuthorized) {
      navigate(redirectTo, { replace: true });
    }
  }, [authLoading, isAuthorized, navigate, redirectTo]);

  const validateField = (field: LoginField, rawValue?: string): string | undefined => {
    if (field === 'email') {
      const res = validateEmail(rawValue ?? email, { required: true, label: 'administrator email' });
      return res.valid ? undefined : res.error;
    }
    const pwd = rawValue ?? password;
    if (!pwd.trim()) {
      return 'Please enter your password.';
    }
    if (pwd.length > 256) {
      return 'Password exceeds maximum allowed length.';
    }
    return undefined;
  };

  const handleFieldBlur = (field: LoginField) => {
    const err = validateField(field);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const clearFieldError = (field: LoginField) => {
    setError('');
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || submitLockRef.current) return;
    setError('');

    const nextErrors: Partial<Record<LoginField, string>> = {};
    const emailErr = validateField('email');
    if (emailErr) nextErrors.email = emailErr;
    const passwordErr = validateField('password');
    if (passwordErr) nextErrors.password = passwordErr;

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError('Please fix the highlighted fields before signing in.');
      focusFirstInvalidField(['email', 'password'], nextErrors, {
        email: emailRef.current,
        password: passwordRef.current,
      });
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const displayError = error || authError;

  return (
    <div className="min-h-screen bg-[#071A40] flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Public Website</span>
          </Link>
        </div>

        <div className="bg-white border border-[#E7E0D8] rounded-xl p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-2.5 mb-5">
            <img
              src={LOGO_URL}
              alt="PRIME HOUSING logo"
              className="h-9 w-auto object-contain shrink-0"
            />
            <span className="font-display text-lg font-semibold tracking-tight text-[#0C2D6B]">
              PRIME HOUSING
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-[#0F766E] mb-4">
            <div className="p-2 rounded-lg bg-[#EBF7F5]">
              <Lock className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold tracking-wide text-[#0F766E]">
              Administrator Portal
            </span>
          </div>

          <h1 className="font-display text-2xl font-medium text-[#1F2937] mb-1.5">
            Administrator Sign In
          </h1>
          <p className="text-xs text-[#4B5563] mb-6 leading-relaxed">
            Authorized personnel only. Public registration is disabled to protect landowner and buyer records.
          </p>

          {displayError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              {displayError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-medium text-[#374151] mb-1"
              >
                Administrator Email <span className="text-red-600">*</span>
              </label>
              <input
                ref={emailRef}
                id="admin-login-email"
                type="email"
                inputMode="email"
                maxLength={254}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                onBlur={() => handleFieldBlur('email')}
                autoComplete="email"
                placeholder="name@example.com"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'admin-login-email-error' : undefined}
                className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.email
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {fieldErrors.email && (
                <p id="admin-login-email-error" className="mt-1 text-xs text-red-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-medium text-[#374151] mb-1"
              >
                Password <span className="text-red-600">*</span>
              </label>
              <input
                ref={passwordRef}
                id="admin-login-password"
                type="password"
                maxLength={256}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                onBlur={() => handleFieldBlur('password')}
                autoComplete="current-password"
                placeholder="••••••••••••"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'admin-login-password-error' : undefined}
                className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                  fieldErrors.password
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-[#D1C9BF] focus:border-[#0C2D6B]'
                }`}
              />
              {fieldErrors.password && (
                <p id="admin-login-password-error" className="mt-1 text-xs text-red-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || authLoading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0C2D6B] hover:bg-[#092252] disabled:opacity-60 rounded-lg transition-colors"
            >
              {submitting ? 'Verifying Credentials...' : 'Sign In to Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
