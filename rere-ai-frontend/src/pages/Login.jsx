import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../components/Toast.jsx';
import { humanMessage } from '../lib/formatters.js';
import logo from '../assets/logo.png';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form) {
  const errors = {};
  if (!form.email.trim()) errors.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'That email address does not look right.';
  if (!form.password) errors.password = 'Enter your password.';
  return errors;
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from || '/dashboard';

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validate(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const session = await signIn(
        { email: form.email.trim().toLowerCase(), password: form.password },
        'login'
      );
      toast.success(`Welcome back${session.user?.name ? `, ${session.user.name}` : ''}.`);
      navigate(from, { replace: true });
    } catch (error) {
      setSubmitError(humanMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <Link
        to="/"
        className="mb-6 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        aria-label="ReRe AI home"
      >
        <img src={logo} alt="ReRe AI" className="h-12 w-auto rounded-lg" />
      </Link>

      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Sign in to see your returns dashboard.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {submitError && (
            <p
              role="alert"
              className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
            >
              {submitError}
            </p>
          )}

          <Field label="Email address" error={errors.email} htmlFor="login-email" required>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className="field-input"
              value={form.email}
              onChange={(event) => setField('email', event.target.value)}
              placeholder="you@yourshop.com"
            />
          </Field>

          <Field label="Password" error={errors.password} htmlFor="login-password" required>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className="field-input"
              value={form.password}
              onChange={(event) => setField('password', event.target.value)}
              placeholder="Your password"
            />
          </Field>

          <Button type="submit" loading={submitting} className="w-full" size="lg">
            Log in
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
          No account yet?{' '}
          <Link
            to="/register"
            className="font-medium text-brand-600 underline-offset-2 hover:underline dark:text-brand-400"
          >
            Create one
          </Link>
        </p>
      </Card>

      <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">
        <Link
          to="/"
          className="underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          ← Back to home
        </Link>
      </p>
    </div>
  );
}
