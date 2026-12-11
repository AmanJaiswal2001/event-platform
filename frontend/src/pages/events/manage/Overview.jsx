import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { CheckCircle2, Circle, Copy, Ticket, Users } from 'lucide-react';
import api, { errorMessage } from '../../../lib/api';
import { formatEventDate } from '../../../lib/format';
import { Alert, Button, Card, Modal, Spinner } from '../../../components/ui';

function Stat({ label, value, sub }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </Card>
  );
}

/** Registrations per day as a simple bar chart (no chart library needed) */
function TimelineChart({ timeline }) {
  if (!timeline.length) return <p className="py-8 text-center text-sm text-slate-500">No registrations yet.</p>;
  const max = Math.max(...timeline.map((d) => d.count));
  const days = timeline.slice(-14);
  return (
    <div className="flex h-40 items-end gap-1.5">
      {days.map((d) => (
        <div key={d.date} className="group flex flex-1 flex-col items-center gap-1">
          <span className="text-xs font-medium text-slate-600 opacity-0 group-hover:opacity-100">{d.count}</span>
          <div className="w-full rounded-t bg-brand-500 transition group-hover:bg-brand-600" style={{ height: `${Math.max((d.count / max) * 100, 4)}%` }} title={`${d.date}: ${d.count}`} />
          <span className="text-[10px] text-slate-400">{d.date.slice(5)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Overview() {
  const { event, setEvent } = useOutletContext();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'cancel' | 'delete'

  useEffect(() => {
    api
      .get(`/events/${event._id}/stats`)
      .then(({ data }) => setStats(data))
      .catch((err) => setError(errorMessage(err)));
  }, [event._id, event.totalRegistrations]);

  const publicUrl = `${window.location.origin}/event/${event.slug}`;

  async function runAction(action) {
    setBusy(action);
    setError('');
    try {
      const { data } = await api.patch(`/events/${event._id}/status`, { action });
      setEvent(data.event);
      setConfirm(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  }

  async function deleteEvent() {
    setBusy('delete');
    try {
      await api.delete(`/events/${event._id}`);
      navigate('/events', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy('');
    }
  }

  function copyLink() {
    navigator.clipboard.writeText(publicUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const checklist = [
    { done: Boolean(event.banner), label: 'Add a banner image', to: 'details' },
    { done: event.landing.sections.length > 0, label: 'Design the landing page', to: 'landing' },
    { done: event.formFields.length > 2, label: 'Customize the registration form', to: 'form' },
    { done: event.tickets.length > 0, label: 'Set up ticket categories', to: 'tickets' },
    { done: event.status === 'published', label: 'Publish the event' },
  ];

  const isCancelled = event.status === 'cancelled';

  return (
    <div className="space-y-6">
      <Alert>{error}</Alert>

      {/* Publishing controls */}
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Publishing</h2>
            <p className="text-sm text-slate-500">
              {isCancelled
                ? 'This event is cancelled.'
                : event.status === 'published'
                  ? event.registrationState.open
                    ? 'Live and accepting registrations.'
                    : `Live, but not accepting registrations: ${event.registrationState.reason}.`
                  : 'Draft: only you can see it (use Preview).'}
            </p>
          </div>
          {!isCancelled && (
            <div className="flex flex-wrap gap-2">
              {event.status === 'published' ? (
                <Button variant="secondary" loading={busy === 'unpublish'} onClick={() => runAction('unpublish')}>
                  Unpublish
                </Button>
              ) : (
                <Button loading={busy === 'publish'} onClick={() => runAction('publish')}>
                  Publish event
                </Button>
              )}
              {event.registrationsClosed ? (
                <Button variant="secondary" loading={busy === 'reopen'} onClick={() => runAction('reopen')}>
                  Reopen registrations
                </Button>
              ) : (
                <Button variant="secondary" loading={busy === 'close'} onClick={() => runAction('close')}>
                  Close registrations
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 rounded-lg bg-slate-50 p-3 sm:flex-row sm:items-center">
          <span className="text-sm text-slate-500">Public link:</span>
          <code className="flex-1 truncate text-sm font-medium text-slate-800">{publicUrl}</code>
          <Button variant="secondary" size="sm" onClick={copyLink}>
            <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied!' : 'Copy'}
          </Button>
        </div>
      </Card>

      {/* Stats */}
      {!stats ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Total registrations" value={stats.totalRegistrations} sub={stats.maxRegistrations ? `Limit: ${stats.maxRegistrations}` : 'No event-wide limit'} />
            <Stat label="Seats remaining" value={stats.seatsRemaining} />
            <Stat label="Event date" value={formatEventDate(event.date, { short: true })} sub={`${event.startTime} - ${event.endTime}`} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="mb-4 flex items-center gap-2 font-semibold">
                <Ticket className="h-4 w-4 text-brand-600" /> Registrations by ticket
              </h3>
              <div className="space-y-4">
                {stats.tickets.map((t) => (
                  <div key={t._id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-medium">{t.name}</span>
                      <span className="text-slate-500">
                        {t.sold} / {t.quantity} · {t.remaining} left
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${(t.sold / t.quantity) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="mb-4 flex items-center gap-2 font-semibold">
                <Users className="h-4 w-4 text-brand-600" /> Registrations over time
              </h3>
              <TimelineChart timeline={stats.timeline} />
            </Card>
          </div>
        </>
      )}

      {/* Setup checklist */}
      <Card className="p-5">
        <h3 className="mb-3 font-semibold">Setup checklist</h3>
        <ul className="space-y-2">
          {checklist.map((item) => (
            <li key={item.label} className="flex items-center gap-2 text-sm">
              {item.done ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Circle className="h-4 w-4 text-slate-300" />}
              {item.to ? (
                <Link to={item.to} className={item.done ? 'text-slate-500' : 'font-medium text-brand-700 hover:underline'}>
                  {item.label}
                </Link>
              ) : (
                <span className={item.done ? 'text-slate-500' : 'font-medium'}>{item.label}</span>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {/* Danger zone */}
      <Card className="border-red-200 p-5">
        <h3 className="font-semibold text-red-700">Danger zone</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {!isCancelled && (
            <Button variant="secondary" onClick={() => setConfirm('cancel')}>
              Cancel event
            </Button>
          )}
          <Button variant="danger" onClick={() => setConfirm('delete')}>
            Delete event
          </Button>
        </div>
      </Card>

      <Modal open={Boolean(confirm)} onClose={() => setConfirm(null)} title={confirm === 'delete' ? 'Delete event?' : 'Cancel event?'}>
        <p className="text-sm text-slate-600">
          {confirm === 'delete'
            ? 'This permanently deletes the event and all of its registrations. This cannot be undone.'
            : 'The public page will show that the event is cancelled and registrations will stop. This cannot be undone.'}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(null)}>
            Keep event
          </Button>
          <Button variant="danger" loading={Boolean(busy)} onClick={() => (confirm === 'delete' ? deleteEvent() : runAction('cancel'))}>
            {confirm === 'delete' ? 'Delete permanently' : 'Cancel event'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
