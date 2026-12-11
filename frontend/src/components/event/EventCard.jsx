import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Users } from 'lucide-react';
import { assetUrl } from '../../lib/api';
import { formatEventDate, formatTime } from '../../lib/format';
import { StatusBadge } from '../ui';

export default function EventCard({ event }) {
  return (
    <Link to={`/events/${event._id}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      {event.banner ? (
        <img src={assetUrl(event.banner)} alt="" className="aspect-[3/1] w-full object-cover" />
      ) : (
        <div className="aspect-[3/1] w-full bg-gradient-to-br from-brand-500 to-slate-800" />
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 font-semibold group-hover:text-brand-700">{event.name}</h3>
          <StatusBadge event={event} />
        </div>
        <p className="flex items-center gap-1.5 text-sm text-slate-500">
          <CalendarDays className="h-4 w-4" /> {formatEventDate(event.date)} · {formatTime(event.startTime)}
        </p>
        <p className="flex items-center gap-1.5 truncate text-sm text-slate-500">
          <MapPin className="h-4 w-4 shrink-0" /> {event.mode === 'online' ? 'Online' : event.venue}
        </p>
        <p className="mt-auto flex items-center gap-1.5 pt-2 text-sm font-medium text-slate-700">
          <Users className="h-4 w-4" /> {event.totalRegistrations} registered
        </p>
      </div>
    </Link>
  );
}
