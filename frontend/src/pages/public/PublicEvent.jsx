import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorMessage } from '../../lib/api';
import { PageLoader } from '../../components/ui';
import EventLandingPage from '../../components/landing/EventLandingPage';

/** Public event page: /event/:slug (no login needed) */
export default function PublicEvent() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/public/events/${slug}`)
      .then(({ data }) => {
        setEvent(data.event);
        document.title = data.event.name;
      })
      .catch((err) => setError(err.response?.status === 404 ? 'not-found' : errorMessage(err)));
  }, [slug]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold">{error === 'not-found' ? 'Event not found' : 'Could not load this event'}</h1>
        <p className="mt-2 text-slate-500">{error === 'not-found' ? 'This event does not exist or is not published yet.' : error}</p>
        <Link to="/" className="mt-6 text-brand-600 hover:underline">
          Go to homepage
        </Link>
      </div>
    );
  }
  if (!event) return <PageLoader label="Loading event..." />;
  return <EventLandingPage event={event} />;
}
