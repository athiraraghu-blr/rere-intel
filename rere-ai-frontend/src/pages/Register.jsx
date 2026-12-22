import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../components/Toast.jsx';
import { humanMessage } from '../lib/formatters.js';
import logo from '../assets/logo.png';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Enter your name.';
  else if (form.name.trim().length < 2) errors.name = 'Your name looks too short.';
  if (!form.email.trim()) errors.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'That email address does not look right.';
  if (!form.password) errors.password = 'Choose a password.';
  else if (form.password.length < MIN_PASSWORD) {
    errors.password = `Use at least ${MIN_PASSWORD} characters.`;
  }
  if (form.confirm !== form.password) errors.confirm = 'The two passwords do not match.';
  return errors;
}

export default function Register() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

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
      await signIn(
        {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
        },
        'register'
      );
      toast.success('Account created — you are signed in.');
      navigate('/dashboard', { replace: true });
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
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Start understanding why your products are returned.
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

          <Field label="Your name" error={errors.name} htmlFor="register-name" required>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              className="field-input"
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
              placeholder="Alex Seller"
            />
          </Field>

          <Field label="Email address" error={errors.email} htmlFor="register-email" required>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              className="field-input"
              value={form.email}
              onChange={(event) => setField('email', event.target.value)}
              placeholder="you@yourshop.com"
            />
          </Field>

          <Field
            label="Password"
            error={errors.password}
            htmlFor="register-password"
            hint={`At least ${MIN_PASSWORD} characters`}
            required
          >
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              className="field-input"
              value={form.password}
              onChange={(event) => setField('password', event.target.value)}
              placeholder="Create a password"
            />
          </Field>

          <Field label="Repeat password" error={errors.confirm} htmlFor="register-confirm" required>
            <input
              id="register-confirm"
              type="password"
              autoComplete="new-password"
              className="field-input"
              value={form.confirm}
              onChange={(event) => setField('confirm', event.target.value)}
              placeholder="Type it again"
            />
          </Field>

          <Button type="submit" loading={submitting} className="w-full" size="lg">
            Create account
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-brand-600 underline-offset-2 hover:underline dark:text-brand-400"
          >
            Log in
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
