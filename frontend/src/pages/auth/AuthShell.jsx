import { Logo } from '../../components/AppLayout';

/** Centered card layout shared by login and signup */
export default function AuthShell({ title, subtitle, children, wide = false }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-brand-50 via-white to-sky-50 px-4 py-10">
      <div className="mb-6">
        <Logo />
      </div>
      <div className={`card w-full p-6 sm:p-8 ${wide ? 'max-w-xl' : 'max-w-md'}`}>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mb-6 mt-1 text-sm text-slate-500">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}
