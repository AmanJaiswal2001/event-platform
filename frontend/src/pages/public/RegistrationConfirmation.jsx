import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { CalendarDays, CheckCircle2, Clock, Download, MapPin, Printer } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import { formatEventDate, formatTime } from '../../lib/format';
import { Button, PageLoader } from '../../components/ui';

/** Confirmation page + downloadable ticket with QR code: /registration/:registrationId */
export default function RegistrationConfirmation() {
  const { registrationId } = useParams();
  const location = useLocation();
  const qrRef = useRef(null);
  const [reg, setReg] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/public/registrations/${registrationId}`)
      .then(({ data }) => setReg(data.registration))
      .catch((err) => setError(errorMessage(err)));
  }, [registrationId]);

  function downloadTicket() {
    // Draw a simple ticket image: event info on the left, QR code on the right
    const qr = qrRef.current?.querySelector('canvas');
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    const primary = reg.event.landing?.theme?.primaryColor || '#4f46e5';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 900, 360);
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, 12, 360);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(reg.event.name.slice(0, 32), 50, 70);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#374151';
    const lines = [
      `Name: ${reg.name}`,
      `Ticket: ${reg.ticket}`,
      `Date: ${formatEventDate(reg.event.date)}, ${formatTime(reg.event.startTime)}`,
      `Where: ${reg.event.mode === 'online' ? 'Online' : reg.event.venue}`.slice(0, 55),
    ];
    lines.forEach((line, i) => ctx.fillText(line, 50, 130 + i * 40));
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = primary;
    ctx.fillText(reg.registrationId, 50, 320);
    if (qr) ctx.drawImage(qr, 620, 50, 240, 240);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `ticket-${reg.registrationId}.png`;
    a.click();
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold">Registration not found</h1>
        <p className="mt-2 text-slate-500">{error}</p>
      </div>
    );
  }
  if (!reg) return <PageLoader />;

  const primary = reg.event.landing?.theme?.primaryColor || '#4f46e5';

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-lg">
        <div className="no-print mb-6 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
          <h1 className="mt-3 text-2xl font-bold">You're registered!</h1>
          {location.state?.justRegistered && (
            <p className="mt-1 text-slate-600">
              A confirmation email has been sent to <b>{reg.email}</b>.
            </p>
          )}
        </div>

        {/* Ticket */}
        <div className="overflow-hidden rounded-2xl bg-white shadow-lg">
          <div className="px-6 py-5 text-white" style={{ backgroundColor: primary }}>
            <p className="text-xs uppercase tracking-widest opacity-80">Event ticket</p>
            <h2 className="mt-1 text-xl font-bold">{reg.event.name}</h2>
          </div>
          <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto]">
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Attendee</p>
                <p className="font-semibold">{reg.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Ticket</p>
                <p className="font-semibold">{reg.ticket}</p>
              </div>
              <p className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-slate-400" /> {formatEventDate(reg.event.date)}
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" /> {formatTime(reg.event.startTime)} - {formatTime(reg.event.endTime)}
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /> {reg.event.mode === 'online' ? 'Online event' : reg.event.venue}
              </p>
            </div>
            <div ref={qrRef} className="flex flex-col items-center gap-2">
              <QRCodeCanvas value={reg.registrationId} size={140} marginSize={1} />
              <code className="text-xs font-semibold">{reg.registrationId}</code>
            </div>
          </div>
          <div className="border-t border-dashed border-slate-300 px-6 py-3 text-center text-xs text-slate-500">
            Show this QR code at the entry
          </div>
        </div>

        <div className="no-print mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={downloadTicket}>
            <Download className="h-4 w-4" /> Download ticket
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
        </div>
        <p className="no-print mt-6 text-center text-sm">
          <Link to={`/event/${reg.event.slug}`} className="text-brand-600 hover:underline">
            ← Back to event page
          </Link>
        </p>
      </div>
    </div>
  );
}
