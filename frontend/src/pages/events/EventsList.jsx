import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { Alert, EmptyState, PageLoader } from '../../components/ui';
import EventCard from '../../components/event/EventCard';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'draft', label: 'Drafts' },
  { value: 'published', label: 'Published' },
];

export default function EventsList() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api
      .get('/events')
      .then(({ data }) => setEvents(data.events))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const visible = useMemo(() => {
    if (!events) return [];
    const today = new Date().toISOString().slice(0, 10);
    return events.filter((e) => {
      const day = e.date.slice(0, 10);
      if (filter === 'upcoming') return day >= today;
      if (filter === 'past') return day < today;
      if (filter === 'draft' || filter === 'published') return e.status === filter;
      return true;
    });
  }, [events, filter]);

  if (error) return <Alert>{error}</Alert>;
  if (!events) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">My events</h1>
        <Link to="/events/new" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          <CalendarPlus className="h-4 w-4" /> New event
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full px-3 py-1 text-sm font-medium ${filter === f.value ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visible.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((e) => (
            <EventCard key={e._id} event={e} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={CalendarPlus}
          title={events.length ? 'No events match this filter' : 'No events yet'}
          action={
            !events.length && (
              <Link to="/events/new" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white">
                Create your first event
              </Link>
            )
          }
        />
      )}
    </div>
  );
}
