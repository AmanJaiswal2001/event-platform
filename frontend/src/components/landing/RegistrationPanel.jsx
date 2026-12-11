import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errorDetails, errorMessage } from '../../lib/api';
import { validateAnswers } from '../../lib/formValidation';
import { Alert, Spinner } from '../ui';
import DynamicField from './DynamicField';

/**
 * Ticket picker + dynamic registration form.
 * In preview mode it renders the same UI but never submits.
 */
export default function RegistrationPanel({ event, preview = false }) {
  const navigate = useNavigate();
  const { registrationState: state = { open: true } } = event;

  const firstAvailable = event.tickets.find((t) => (t.remaining ?? t.quantity - (t.sold || 0)) > 0);
  const [ticketId, setTicketId] = useState(firstAvailable?._id || '');
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setValue = (key, value) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: '' }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (preview) return setFormError('This is a preview. Publish the event to accept registrations.');

    const clientErrors = validateAnswers(event.formFields, values);
    if (!ticketId) clientErrors.ticketId = 'Please choose a ticket';
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) {
      setFormError('Please fix the highlighted fields.');
      document.getElementById(`field-${Object.keys(clientErrors)[0]}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post(`/public/events/${event.slug}/register`, { ticketId, answers: values });
      navigate(`/registration/${data.registrationId}`, { state: { justRegistered: true } });
    } catch (err) {
      setErrors(errorDetails(err));
      setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (!preview && !state.open) {
    return (
      <div className="rounded-xl border border-black/10 bg-white/70 p-6 text-center">
        <p className="text-lg font-semibold">Registrations are not open</p>
        <p className="mt-1 text-sm opacity-75">{state.reason}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-xl border border-black/10 bg-white p-5 text-slate-900 shadow-sm sm:p-6">
      <div>
        <p className="mb-2 text-sm font-medium">
          Choose your ticket <span className="text-red-500">*</span>
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {event.tickets.map((t) => {
            const remaining = t.remaining ?? t.quantity - (t.sold || 0);
            const soldOut = remaining <= 0;
            const selected = ticketId === t._id;
            return (
              <label
                key={t._id || t.name}
                className={`flex cursor-pointer flex-col rounded-lg border-2 p-3 transition ${
                  soldOut ? 'cursor-not-allowed opacity-50' : ''
                }`}
                style={{ borderColor: selected ? 'var(--primary)' : '#e2e8f0' }}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="ticket"
                    checked={selected}
                    disabled={soldOut}
                    onChange={() => setTicketId(t._id)}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  <span className="font-medium">{t.name}</span>
                  <span className="ml-auto text-xs font-semibold text-emerald-600">FREE</span>
                </span>
                {t.description && <span className="mt-1 text-xs text-slate-500">{t.description}</span>}
                <span className={`mt-1 text-xs ${remaining <= 10 ? 'text-amber-600' : 'text-slate-500'}`}>
                  {soldOut ? 'Sold out' : `${remaining} seats left`}
                </span>
              </label>
            );
          })}
        </div>
        {errors.ticketId && <p className="mt-1 text-xs text-red-600">{errors.ticketId}</p>}
      </div>

      {event.formFields.map((field) => (
        <DynamicField
          key={field.key}
          field={field}
          value={values[field.key]}
          onChange={(v) => setValue(field.key, v)}
          error={errors[field.key]}
        />
      ))}

      <Alert>{formError}</Alert>

      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 font-semibold text-white shadow transition hover:opacity-90 disabled:opacity-60"
        style={{ backgroundColor: 'var(--primary)' }}
      >
        {submitting && <Spinner className="h-4 w-4 text-white" />}
        {submitting ? 'Registering...' : 'Register now'}
      </button>
    </form>
  );
}
