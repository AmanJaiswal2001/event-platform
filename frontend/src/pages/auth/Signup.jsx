import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ImagePlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { errorDetails, errorMessage } from '../../lib/api';
import { EMAIL_RE, PHONE_RE } from '../../lib/formValidation';
import { Alert, Button, Input, Textarea } from '../../components/ui';
import AuthShell from './AuthShell';

function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Organization name is required';
  if (!EMAIL_RE.test(v.email)) e.email = 'Enter a valid email address';
  if (!PHONE_RE.test(v.phone)) e.phone = 'Enter a valid phone number';
  if (v.password.length < 8) e.password = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(v.password) || !/[0-9]/.test(v.password)) e.password = 'Use at least one letter and one number';
  if (v.confirm !== v.password) e.confirm = 'Passwords do not match';
  return e;
}

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [values, setValues] = useState({ name: '', email: '', phone: '', password: '', confirm: '', description: '' });
  const [logo, setLogo] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: '' }));
  };

  function pickLogo(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      setErrors((er) => ({ ...er, logo: 'Choose an image under 5 MB' }));
      return;
    }
    setErrors((er) => ({ ...er, logo: '' }));
    setLogo(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body = new FormData();
    ['name', 'email', 'phone', 'password', 'description'].forEach((k) => body.append(k, values[k]));
    if (logo) body.append('logo', logo);

    setLoading(true);
    setFormError('');
    try {
      await signup(body);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(errorDetails(err));
      setFormError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Create your organization" subtitle="Start publishing events in minutes" wide>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Alert>{formError}</Alert>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-brand-500"
            aria-label="Upload logo"
          >
            {logo ? <img src={URL.createObjectURL(logo)} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 text-slate-400" />}
          </button>
          <div className="text-sm">
            <p className="font-medium text-slate-700">Organization logo</p>
            <p className={errors.logo ? 'text-red-600' : 'text-slate-500'}>{errors.logo || 'PNG or JPG, up to 5 MB (optional)'}</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickLogo} />
        </div>

        <Input label="Organization name" required name="name" value={values.name} onChange={set('name')} error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Email" required type="email" name="email" autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} />
          <Input label="Phone" required type="tel" name="phone" value={values.phone} onChange={set('phone')} error={errors.phone} placeholder="+91 98765 43210" />
          <Input label="Password" required type="password" name="password" autoComplete="new-password" value={values.password} onChange={set('password')} error={errors.password} hint="8+ characters, a letter and a number" />
          <Input label="Confirm password" required type="password" name="confirm" autoComplete="new-password" value={values.confirm} onChange={set('confirm')} error={errors.confirm} />
        </div>
        <Textarea label="About your organization" name="description" rows={3} value={values.description} onChange={set('description')} error={errors.description} />

        <Button type="submit" loading={loading} className="w-full">
          Create account
        </Button>
        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
