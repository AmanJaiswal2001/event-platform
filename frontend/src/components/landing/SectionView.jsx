import { Mail, MapPin, Phone } from 'lucide-react';
import { assetUrl } from '../../lib/api';
import { safeUrl } from '../../lib/format';

/*
 * Read-only rendering of each landing page section type.
 * All user text is rendered by React (auto-escaped) and links go through
 * safeUrl(), so organizers can't inject scripts into the public page.
 */

const Paragraphs = ({ text }) =>
  String(text || '')
    .split(/\n{2,}/)
    .map((p, i) => (
      <p key={i} className="whitespace-pre-line leading-relaxed opacity-90">
        {p}
      </p>
    ));

function About({ content }) {
  return <div className="space-y-3">{content.text ? <Paragraphs text={content.text} /> : <Placeholder />}</div>;
}

function Schedule({ content }) {
  const items = content.items || [];
  if (!items.length) return <Placeholder />;
  return (
    <ol className="relative space-y-5 border-l-2 pl-6" style={{ borderColor: 'var(--primary)' }}>
      {items.map((item, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full" style={{ backgroundColor: 'var(--primary)' }} />
          <p className="text-sm font-semibold" style={{ color: 'var(--primary)' }}>
            {item.time}
          </p>
          <p className="font-semibold">{item.title}</p>
          {item.description && <p className="text-sm opacity-80">{item.description}</p>}
        </li>
      ))}
    </ol>
  );
}

function Speakers({ content }) {
  const items = content.items || [];
  if (!items.length) return <Placeholder />;
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((s, i) => (
        <div key={i} className="text-center">
          {s.photo ? (
            <img src={assetUrl(s.photo)} alt={s.name} className="mx-auto h-28 w-28 rounded-full object-cover shadow" />
          ) : (
            <div
              className="mx-auto flex h-28 w-28 items-center justify-center rounded-full text-3xl font-bold text-white"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              {s.name?.[0] || '?'}
            </div>
          )}
          <p className="mt-3 font-semibold">{s.name}</p>
          {s.role && <p className="text-sm opacity-75">{s.role}</p>}
          {s.bio && <p className="mt-2 text-sm opacity-80">{s.bio}</p>}
        </div>
      ))}
    </div>
  );
}

function Sponsors({ content }) {
  const items = content.items || [];
  if (!items.length) return <Placeholder />;
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      {items.map((s, i) => {
        const inner = s.logo ? (
          <img src={assetUrl(s.logo)} alt={s.name} className="h-16 max-w-[160px] object-contain" />
        ) : (
          <span className="text-lg font-semibold">{s.name}</span>
        );
        const href = safeUrl(s.url);
        return (
          <div key={i} className="flex h-24 min-w-[140px] items-center justify-center rounded-lg bg-white/80 px-4 shadow-sm">
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer" title={s.name}>
                {inner}
              </a>
            ) : (
              inner
            )}
          </div>
        );
      })}
    </div>
  );
}

function Venue({ content, event }) {
  const address = content.address || event.venue;
  const mapUrl = safeUrl(content.mapUrl);
  return (
    <div className="space-y-2">
      {event.mode === 'online' ? (
        <p>This is an online event. The joining link will be shared with registered participants.</p>
      ) : (
        <p className="flex items-start gap-2">
          <MapPin className="mt-1 h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} /> {address || 'Venue to be announced'}
        </p>
      )}
      {content.notes && <p className="whitespace-pre-line text-sm opacity-80">{content.notes}</p>}
      {mapUrl && (
        <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-medium underline" style={{ color: 'var(--primary)' }}>
          Open in Maps →
        </a>
      )}
    </div>
  );
}

function Faqs({ content }) {
  const items = content.items || [];
  if (!items.length) return <Placeholder />;
  return (
    <div className="divide-y divide-black/10 rounded-lg border border-black/10 bg-white/60">
      {items.map((f, i) => (
        <details key={i} className="group px-4 py-3">
          <summary className="cursor-pointer list-none font-medium">
            <span className="mr-2 inline-block transition group-open:rotate-90">›</span>
            {f.question}
          </summary>
          <p className="mt-2 whitespace-pre-line pl-5 text-sm opacity-80">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}

function Contact({ content, event }) {
  const email = content.email || event.contactEmail;
  const phone = content.phone || event.contactPhone;
  return (
    <div className="space-y-2">
      {content.text && <p className="opacity-90">{content.text}</p>}
      {email && (
        <a href={`mailto:${email}`} className="flex items-center gap-2 hover:underline">
          <Mail className="h-4 w-4" style={{ color: 'var(--primary)' }} /> {email}
        </a>
      )}
      {phone && (
        <a href={`tel:${phone}`} className="flex items-center gap-2 hover:underline">
          <Phone className="h-4 w-4" style={{ color: 'var(--primary)' }} /> {phone}
        </a>
      )}
      {!email && !phone && !content.text && <Placeholder />}
    </div>
  );
}

function Gallery({ content }) {
  const images = content.images || [];
  if (!images.length) return <Placeholder />;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
      {images.map((src, i) => (
        <img key={i} src={assetUrl(src)} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
      ))}
    </div>
  );
}

function Placeholder() {
  return <p className="text-sm italic opacity-50">Nothing here yet.</p>;
}

const VIEWS = {
  about: About,
  schedule: Schedule,
  speakers: Speakers,
  sponsors: Sponsors,
  venue: Venue,
  faqs: Faqs,
  contact: Contact,
  gallery: Gallery,
};

export default function SectionView({ section, event }) {
  const View = VIEWS[section.type];
  if (!View) return null;
  return <View content={section.content || {}} event={event} />;
}
