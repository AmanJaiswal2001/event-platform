import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Download, Search, Users } from 'lucide-react';
import api, { errorMessage } from '../../../lib/api';
import { formatDateTime } from '../../../lib/format';
import { Alert, Badge, Button, EmptyState, Modal, Spinner } from '../../../components/ui';

const formatAnswer = (value) => {
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value ?? '');
};

function ParticipantDetails({ eventId, registrationId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api
      .get(`/events/${eventId}/registrations/${registrationId}`)
      .then((res) => setData(res.data.registration))
      .catch((err) => setError(errorMessage(err)));
  }, [eventId, registrationId]);

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <div className="flex justify-center py-6"><Spinner /></div>;
  return (
    <dl className="divide-y divide-slate-100 text-sm">
      {[
        ['Registration ID', data.registrationId],
        ['Ticket', data.ticket.name],
        ['Registered at', formatDateTime(data.createdAt)],
        ...data.answers.map((a) => [a.label, formatAnswer(a.value)]),
      ].map(([label, value]) => (
        <div key={label} className="grid grid-cols-3 gap-3 py-2">
          <dt className="text-slate-500">{label}</dt>
          <dd className="col-span-2 break-words font-medium">{value || '-'}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Participants() {
  const { event } = useOutletContext();
  const [filters, setFilters] = useState({ search: '', ticket: '', from: '', to: '' });
  const [search, setSearch] = useState(''); // debounced copy of filters.search
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [exporting, setExporting] = useState(false);

  // Wait until the user stops typing before searching
  useEffect(() => {
    const t = setTimeout(() => setSearch(filters.search), 350);
    return () => clearTimeout(t);
  }, [filters.search]);

  const params = { search, ticket: filters.ticket, from: filters.from, to: filters.to };

  useEffect(() => {
    setLoading(true);
    api
      .get(`/events/${event._id}/registrations`, { params: { ...params, page } })
      .then(({ data }) => {
        setResult(data);
        setError('');
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event._id, search, filters.ticket, filters.from, filters.to, page]);

  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };

  async function exportCsv() {
    setExporting(true);
    try {
      const { data } = await api.get(`/events/${event._id}/registrations/export`, { params, responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event.slug}-participants.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  const hasFilters = filters.search || filters.ticket || filters.from || filters.to;

  return (
    <div className="space-y-4">
      <div className="card grid gap-3 p-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end">
        <label className="relative block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Search</span>
          <Search className="absolute bottom-2.5 left-3 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Name, email or phone" value={filters.search} onChange={setFilter('search')} />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-slate-700">Ticket</span>
          <select className="input" value={filters.ticket} onChange={setFilter('ticket')}>
            <option value="">All tickets</option>
            {event.tickets.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-slate-700">From</span>
          <input type="date" className="input" value={filters.from} onChange={setFilter('from')} />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-slate-700">To</span>
          <input type="date" className="input" value={filters.to} onChange={setFilter('to')} />
        </label>
        <Button variant="secondary" onClick={exportCsv} loading={exporting} disabled={!result?.total}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <Alert>{error}</Alert>

      {!result ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : result.total === 0 ? (
        <EmptyState
          icon={Users}
          title={hasFilters ? 'No participants match your filters' : 'No registrations yet'}
          description={hasFilters ? 'Try a different search or clear the filters.' : 'Share the public link to start collecting registrations.'}
        />
      ) : (
        <div className={`card overflow-hidden ${loading ? 'opacity-60' : ''}`}>
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-sm text-slate-500">
            <span>{result.total} participant{result.total === 1 ? '' : 's'}</span>
            {loading && <Spinner className="h-4 w-4" />}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="hidden px-4 py-3 md:table-cell">Phone</th>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Registered</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.items.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium">{r.name}</td>
                    <td className="max-w-[200px] truncate px-4 py-3">{r.email}</td>
                    <td className="hidden px-4 py-3 md:table-cell">{r.phone || '-'}</td>
                    <td className="px-4 py-3">
                      <Badge color="blue">{r.ticket.name}</Badge>
                    </td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-slate-500 lg:table-cell">{formatDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelected(r.registrationId)}>
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-slate-500">
                Page {result.page} of {result.pages}
              </span>
              <Button variant="secondary" size="sm" disabled={page >= result.pages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Participant details" wide>
        {selected && <ParticipantDetails eventId={event._id} registrationId={selected} />}
      </Modal>
    </div>
  );
}
