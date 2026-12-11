import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Eye } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { Alert, PageLoader, StatusBadge } from '../../components/ui';

const TABS = [
  { to: '', label: 'Overview', end: true },
  { to: 'details', label: 'Details' },
  { to: 'landing', label: 'Landing page' },
  { to: 'form', label: 'Registration form' },
  { to: 'tickets', label: 'Tickets' },
  { to: 'participants', label: 'Participants' },
];

/**
 * Loads one event and shares it with the tab pages via <Outlet context>.
 * Tabs call setEvent(updatedEvent) after saving, so the header stays in sync.
 */
export default function ManageEvent() {
  const { id } = useParams();
  const location = useLocation();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setEvent(null);
    api
      .get(`/events/${id}`)
      .then(({ data }) => setEvent(data.event))
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  if (error) {
    return (
      <div className="space-y-4">
        <Alert>{error}</Alert>
        <Link to="/events" className="text-sm text-brand-600 hover:underline">
          ← Back to events
        </Link>
      </div>
    );
  }
  if (!event) return <PageLoader />;

  const publicUrl = `/event/${event.slug}`;

  return (
    <div className="space-y-5">
      <div>
        <Link to="/events" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> All events
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{event.name}</h1>
            <StatusBadge event={event} />
          </div>
          <div className="flex gap-2">
            <Link to={`/events/${event._id}/preview`} target="_blank" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50">
              <Eye className="h-4 w-4" /> Preview
            </Link>
            {event.status === 'published' && (
              <a href={publicUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700">
                <ExternalLink className="h-4 w-4" /> Public page
              </a>
            )}
          </div>
        </div>
      </div>

      {location.state?.created && <Alert type="success">Event created! Next, design the landing page, adjust the form and tickets, then publish.</Alert>}

      <nav className="-mx-4 overflow-x-auto border-b border-slate-200 px-4">
        <div className="flex min-w-max gap-1">
          {TABS.map((tab) => (
            <NavLink
              key={tab.label}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `border-b-2 px-3 py-2.5 text-sm font-medium ${isActive ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </div>
      </nav>

      <Outlet context={{ event, setEvent }} />
    </div>
  );
}
