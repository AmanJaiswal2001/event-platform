import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CalendarDays, CalendarPlus, History, Users } from 'lucide-react';
import api, { errorMessage } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { Alert, Card, EmptyState, PageLoader } from '../components/ui';
import EventCard from '../components/event/EventCard';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { org } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <PageLoader />;

  const { stats, upcomingEvents, pastEvents, recentRegistrations } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Hello, {org.name} 👋</h1>
          <p className="text-sm text-slate-500">Here is what's happening with your events.</p>
        </div>
        <Link to="/events/new" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-brand-700">
          <CalendarPlus className="h-4 w-4" /> Create new event
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={CalendarDays} label="Total events" value={stats.totalEvents} color="bg-brand-50 text-brand-600" />
        <StatCard icon={CalendarCheck} label="Active events" value={stats.activeEvents} color="bg-emerald-50 text-emerald-600" />
        <StatCard icon={Users} label="Total registrations" value={stats.totalRegistrations} color="bg-amber-50 text-amber-600" />
      </div>

      {stats.totalEvents === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title="No events yet"
          description="Create your first event, design its landing page and start collecting registrations."
          action={
            <Link to="/events/new" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white">
              Create event
            </Link>
          }
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <CalendarDays className="h-5 w-5 text-brand-600" /> Upcoming events
              </h2>
              {upcomingEvents.length ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {upcomingEvents.map((e) => (
                    <EventCard key={e._id} event={e} />
                  ))}
                </div>
              ) : (
                <EmptyState title="No upcoming events" description="Events with a future date will appear here." />
              )}
            </section>

            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <History className="h-5 w-5 text-slate-500" /> Past events
              </h2>
              {pastEvents.length ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {pastEvents.map((e) => (
                    <EventCard key={e._id} event={e} />
                  ))}
                </div>
              ) : (
                <EmptyState title="No past events" />
              )}
            </section>
          </div>

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <Users className="h-5 w-5 text-amber-500" /> Recent registrations
            </h2>
            <Card className="divide-y divide-slate-100">
              {recentRegistrations.length ? (
                recentRegistrations.map((r) => (
                  <div key={r._id} className="p-4">
                    <p className="font-medium">{r.name}</p>
                    <p className="truncate text-sm text-slate-500">{r.email}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {r.event?.name} · {r.ticket.name} · {formatDateTime(r.createdAt)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="p-6 text-center text-sm text-slate-500">No registrations yet.</p>
              )}
            </Card>
          </section>
        </div>
      )}
    </div>
  );
}
