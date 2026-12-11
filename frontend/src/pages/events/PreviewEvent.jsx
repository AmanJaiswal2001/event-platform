import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorMessage } from '../../lib/api';
import { Alert, PageLoader } from '../../components/ui';
import EventLandingPage from '../../components/landing/EventLandingPage';

/** Full-page preview of the saved landing page (works for drafts too) */
export default function PreviewEvent() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/events/${id}`)
      .then(({ data }) => setEvent(data.event))
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  if (error) return <Alert className="m-6">{error}</Alert>;
  if (!event) return <PageLoader />;

  return (
    <div>
      <div className="sticky top-0 z-40 flex items-center justify-center gap-3 bg-amber-400 px-4 py-2 text-sm font-medium text-amber-950">
        Preview mode: this is how visitors will see your page.
        <Link to={`/events/${id}/landing`} className="underline">
          Back to editor
        </Link>
      </div>
      <EventLandingPage event={event} preview />
    </div>
  );
}
