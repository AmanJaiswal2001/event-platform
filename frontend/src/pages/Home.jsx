import { Link } from 'react-router-dom';
import { ClipboardList, LayoutTemplate, Ticket, Users } from 'lucide-react';
import { Logo } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';

const features = [
  { icon: LayoutTemplate, title: 'Landing page builder', text: 'Design a beautiful event page with no code.' },
  { icon: ClipboardList, title: 'Custom registration forms', text: 'Collect exactly the details you need.' },
  { icon: Ticket, title: 'Ticket categories', text: 'Student, VIP, General with seat limits.' },
  { icon: Users, title: 'Participant management', text: 'Search, filter and export to CSV.' },
];

export default function Home() {
  const { org } = useAuth();
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-sky-50">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Logo />
        <div className="flex gap-2">
          {org ? (
            <Link to="/dashboard" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white">
                Log in
              </Link>
              <Link to="/signup" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
                Get started
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-16 text-center md:py-24">
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 md:text-6xl">
          Create events. <span className="text-brand-600">Fill seats.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-slate-600">
          Build a landing page, collect registrations and manage participants, all from one dashboard. Free for attendees.
        </p>
        <Link to={org ? '/events/new' : '/signup'} className="mt-8 inline-block rounded-lg bg-brand-600 px-6 py-3 font-semibold text-white shadow-lg hover:bg-brand-700">
          Create your first event
        </Link>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-20 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card p-5">
            <Icon className="h-6 w-6 text-brand-600" />
            <h3 className="mt-3 font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
