import { CalendarDays, Clock, Globe, MapPin, PlayCircle, Ticket } from 'lucide-react';
import { assetUrl } from '../../lib/api';
import { formatEventDate, formatTime, safeUrl } from '../../lib/format';
import RegistrationPanel from './RegistrationPanel';
import SectionView from './SectionView';

/**
 * The full public landing page of an event, driven entirely by data:
 * event.landing.template, .theme, .heading, .highlights and .sections.
 * Used by the public page, the full preview page and the builder's live preview.
 */
export default function EventLandingPage({ event, preview = false }) {
  const { landing } = event;
  const { theme } = landing;
  const isModern = landing.template === 'modern';
  const sections = landing.sections.filter((s) => s.visible);
  const videoUrl = safeUrl(event.videoUrl);

  // Theme values become CSS variables that the sections use
  const style = {
    '--primary': theme.primaryColor,
    backgroundColor: theme.backgroundColor,
    color: theme.textColor,
    fontFamily: `'${theme.fontFamily}', system-ui, sans-serif`,
  };

  const facts = [
    { icon: CalendarDays, text: formatEventDate(event.date) },
    { icon: Clock, text: `${formatTime(event.startTime)} - ${formatTime(event.endTime)}` },
    event.mode === 'online' ? { icon: Globe, text: 'Online event' } : { icon: MapPin, text: event.venue },
    { icon: Ticket, text: `${event.seatsRemaining ?? '-'} seats left` },
  ];

  const heading = landing.heading || event.name;

  return (
    <div style={style} className="min-h-full">
      {event.status === 'cancelled' && (
        <div className="bg-red-600 px-4 py-2 text-center text-sm font-medium text-white">This event has been cancelled.</div>
      )}

      {/* ---------- Hero ---------- */}
      {isModern ? (
        <header className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-16">
          <div>
            {event.logo && <img src={assetUrl(event.logo)} alt="" className="mb-4 h-14 w-14 rounded-lg object-cover" />}
            <span
              className="inline-block rounded-full px-3 py-1 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              {event.category}
            </span>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight md:text-5xl">{heading}</h1>
            {landing.subheading && <p className="mt-3 text-lg opacity-80">{landing.subheading}</p>}
            <a
              href="#register"
              className="mt-6 inline-block rounded-lg px-6 py-3 font-semibold text-white shadow-lg hover:opacity-90"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              Register for free
            </a>
          </div>
          {event.banner ? (
            <img src={assetUrl(event.banner)} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover shadow-xl" />
          ) : (
            <div className="aspect-[4/3] w-full rounded-2xl opacity-90" style={{ background: 'linear-gradient(135deg, var(--primary), #0f172a)' }} />
          )}
        </header>
      ) : (
        <header className="relative overflow-hidden">
          {event.banner ? (
            <img src={assetUrl(event.banner)} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, var(--primary), #0f172a)' }} />
          )}
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative mx-auto max-w-4xl px-4 py-20 text-center text-white md:py-28">
            {event.logo && <img src={assetUrl(event.logo)} alt="" className="mx-auto mb-4 h-16 w-16 rounded-xl object-cover ring-2 ring-white/50" />}
            <p className="text-sm font-semibold uppercase tracking-widest opacity-80">{event.category}</p>
            <h1 className="mt-2 text-3xl font-extrabold md:text-5xl">{heading}</h1>
            {landing.subheading && <p className="mx-auto mt-4 max-w-2xl text-lg opacity-90">{landing.subheading}</p>}
            <a
              href="#register"
              className="mt-8 inline-block rounded-lg px-6 py-3 font-semibold text-white shadow-lg hover:opacity-90"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              Register for free
            </a>
          </div>
        </header>
      )}

      {/* ---------- Key facts ---------- */}
      <div className="mx-auto -mt-px max-w-6xl px-4">
        <div className={`grid gap-3 rounded-xl border border-black/10 bg-white p-4 text-slate-800 shadow-sm sm:grid-cols-2 lg:grid-cols-4 ${isModern ? '' : 'md:-mt-8 md:relative'}`}>
          {facts.map(({ icon: Icon, text }, i) => (
            <div key={i} className="flex items-center gap-2 text-sm font-medium">
              <Icon className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
              <span className="truncate">{text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ---------- Highlights ---------- */}
      {landing.highlights.length > 0 && (
        <div className="mx-auto mt-8 flex max-w-6xl flex-wrap justify-center gap-2 px-4">
          {landing.highlights.filter(Boolean).map((h, i) => (
            <span key={i} className="rounded-full border px-4 py-1.5 text-sm font-medium" style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}>
              ✦ {h}
            </span>
          ))}
        </div>
      )}

      {videoUrl && (
        <div className="mt-6 text-center">
          <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium underline" style={{ color: 'var(--primary)' }}>
            <PlayCircle className="h-5 w-5" /> Watch the promo video
          </a>
        </div>
      )}

      {/* ---------- Sections (in the organizer's order) ---------- */}
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
        {sections.map((section, i) => (
          <section
            key={section.key}
            id={section.type}
            className={isModern ? 'rounded-2xl border border-black/5 bg-white/60 p-6 shadow-sm md:p-8' : `py-6 ${i > 0 ? 'border-t border-black/10' : ''}`}
          >
            <h2 className={`mb-5 text-2xl font-bold ${isModern ? '' : 'text-center'}`}>
              {section.title}
              <span className={`mt-2 block h-1 w-12 rounded ${isModern ? '' : 'mx-auto'}`} style={{ backgroundColor: 'var(--primary)' }} />
            </h2>
            <SectionView section={section} event={event} />
          </section>
        ))}

        {event.images?.length > 0 && !sections.some((s) => s.type === 'gallery') && (
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {event.images.map((src, i) => (
              <img key={i} src={assetUrl(src)} alt="" className="aspect-square w-full rounded-lg object-cover" />
            ))}
          </section>
        )}

        {/* ---------- Registration ---------- */}
        <section id="register" className="scroll-mt-20 py-6">
          <h2 className="mb-5 text-center text-2xl font-bold">
            Register now
            <span className="mx-auto mt-2 block h-1 w-12 rounded" style={{ backgroundColor: 'var(--primary)' }} />
          </h2>
          <div className="mx-auto max-w-2xl">
            <RegistrationPanel event={event} preview={preview} />
          </div>
        </section>
      </div>

      <footer className="border-t border-black/10 py-6 text-center text-sm opacity-70">
        Organized by {event.organization?.name || event.organizer?.name || 'the organizer'} · Powered by EventHub
      </footer>
    </div>
  );
}
