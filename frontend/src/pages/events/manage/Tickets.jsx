import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import api, { errorMessage } from '../../../lib/api';
import { fromDateTimeLocal, toDateTimeLocal } from '../../../lib/format';
import { Alert, Button, Card, Input } from '../../../components/ui';

function toFormState(event) {
  return {
    tickets: event.tickets.map((t) => ({ _id: t._id, name: t.name, description: t.description, quantity: String(t.quantity), sold: t.sold })),
    maxRegistrations: event.maxRegistrations ? String(event.maxRegistrations) : '',
    registrationStart: toDateTimeLocal(event.registrationStart),
    registrationEnd: toDateTimeLocal(event.registrationEnd),
  };
}

function validate(state) {
  const errors = {};
  if (!state.tickets.length) errors.form = 'Add at least one ticket category';
  state.tickets.forEach((t, i) => {
    const qty = Number(t.quantity);
    if (!t.name.trim()) errors[`name-${i}`] = 'Name is required';
    if (!Number.isInteger(qty) || qty < 1) errors[`quantity-${i}`] = 'Enter a whole number ≥ 1';
    else if (qty < t.sold) errors[`quantity-${i}`] = `Already ${t.sold} registered`;
  });
  if (state.maxRegistrations !== '' && (!Number.isInteger(Number(state.maxRegistrations)) || Number(state.maxRegistrations) < 0)) {
    errors.maxRegistrations = 'Enter a whole number (leave empty for no limit)';
  }
  if (state.registrationStart && state.registrationEnd && state.registrationEnd <= state.registrationStart) {
    errors.registrationEnd = 'End must be after start';
  }
  return errors;
}

export default function Tickets() {
  const { event, setEvent } = useOutletContext();
  const [state, setState] = useState(() => toFormState(event));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  const set = (patch) => {
    setState((s) => ({ ...s, ...patch }));
    setMessage({ type: '', text: '' });
  };
  const setTicket = (i, patch) => set({ tickets: state.tickets.map((t, j) => (j === i ? { ...t, ...patch } : t)) });

  const totalSeats = state.tickets.reduce((sum, t) => sum + (Number(t.quantity) || 0), 0);

  async function save(e) {
    e.preventDefault();
    const errs = validate(state);
    setErrors(errs);
    if (Object.keys(errs).length) return setMessage({ type: 'error', text: errs.form || 'Please fix the highlighted fields.' });

    setSaving(true);
    try {
      const { data } = await api.put(`/events/${event._id}/tickets`, {
        tickets: state.tickets.map((t) => ({ _id: t._id, name: t.name, description: t.description, quantity: Number(t.quantity) })),
        maxRegistrations: Number(state.maxRegistrations) || 0,
        registrationStart: fromDateTimeLocal(state.registrationStart),
        registrationEnd: fromDateTimeLocal(state.registrationEnd),
      });
      setEvent(data.event);
      setState(toFormState(data.event));
      setMessage({ type: 'success', text: 'Tickets & capacity saved.' });
    } catch (err) {
      setMessage({ type: 'error', text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} noValidate className="max-w-3xl space-y-6">
      <Card className="p-5">
        <h2 className="font-semibold">Ticket categories</h2>
        <p className="mb-4 text-sm text-slate-500">All tickets are free. Each category has its own seat limit.</p>
        <div className="space-y-3">
          {state.tickets.map((t, i) => (
            <div key={t._id || i} className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_1.5fr_110px_auto] sm:items-start">
              <Input label="Name" value={t.name} onChange={(e) => setTicket(i, { name: e.target.value })} error={errors[`name-${i}`]} placeholder="Student Pass" />
              <Input label="Description" value={t.description} onChange={(e) => setTicket(i, { description: e.target.value })} placeholder="Valid college ID required" />
              <Input
                label="Seats"
                type="number"
                min={1}
                value={t.quantity}
                onChange={(e) => setTicket(i, { quantity: e.target.value })}
                error={errors[`quantity-${i}`]}
                hint={t.sold ? `${t.sold} registered` : undefined}
              />
              <button
                type="button"
                disabled={t.sold > 0}
                title={t.sold > 0 ? 'Has registrations, cannot delete' : 'Delete'}
                onClick={() => set({ tickets: state.tickets.filter((_, j) => j !== i) })}
                className="self-center rounded p-2 text-red-500 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30 sm:mt-6"
                aria-label="Delete ticket"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => set({ tickets: [...state.tickets, { name: '', description: '', quantity: '50', sold: 0 }] })}>
          <Plus className="h-4 w-4" /> Add ticket category
        </Button>
        <p className="mt-3 text-sm text-slate-500">Total seats across categories: {totalSeats}</p>
      </Card>

      <Card className="space-y-4 p-5">
        <h2 className="font-semibold">Capacity & registration window</h2>
        <Input
          label="Maximum registrations for the event"
          type="number"
          min={0}
          value={state.maxRegistrations}
          onChange={(e) => set({ maxRegistrations: e.target.value })}
          error={errors.maxRegistrations}
          hint="Optional overall cap. Leave empty to only use per-ticket limits."
          className="max-w-xs"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Registrations open" type="datetime-local" value={state.registrationStart} onChange={(e) => set({ registrationStart: e.target.value })} hint="Empty = open as soon as published" />
          <Input
            label="Registrations close"
            type="datetime-local"
            value={state.registrationEnd}
            onChange={(e) => set({ registrationEnd: e.target.value })}
            error={errors.registrationEnd}
            hint="Registrations stop automatically after this"
          />
        </div>
      </Card>

      <div className="flex items-center justify-end gap-3">
        {message.text && <Alert type={message.type} className="mr-auto">{message.text}</Alert>}
        <Button type="submit" loading={saving}>
          Save tickets
        </Button>
      </div>
    </form>
  );
}
