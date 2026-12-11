import { Link, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute, { GuestRoute } from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import Dashboard from './pages/Dashboard';
import EventsList from './pages/events/EventsList';
import CreateEvent from './pages/events/CreateEvent';
import ManageEvent from './pages/events/ManageEvent';
import PreviewEvent from './pages/events/PreviewEvent';
import Overview from './pages/events/manage/Overview';
import EditDetails from './pages/events/manage/EditDetails';
import LandingBuilder from './pages/events/manage/LandingBuilder';
import FormBuilder from './pages/events/manage/FormBuilder';
import Tickets from './pages/events/manage/Tickets';
import Participants from './pages/events/manage/Participants';
import PublicEvent from './pages/public/PublicEvent';
import RegistrationConfirmation from './pages/public/RegistrationConfirmation';

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center text-center">
      <h1 className="text-5xl font-bold text-slate-300">404</h1>
      <p className="mt-2 text-slate-600">Page not found</p>
      <Link to="/" className="mt-4 text-brand-600 hover:underline">
        Go home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Home />} />
      <Route path="/event/:slug" element={<PublicEvent />} />
      <Route path="/registration/:registrationId" element={<RegistrationConfirmation />} />

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>

      {/* Organization (login required) */}
      <Route element={<ProtectedRoute />}>
        <Route path="/events/:id/preview" element={<PreviewEvent />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/events" element={<EventsList />} />
          <Route path="/events/new" element={<CreateEvent />} />
          <Route path="/events/:id" element={<ManageEvent />}>
            <Route index element={<Overview />} />
            <Route path="details" element={<EditDetails />} />
            <Route path="landing" element={<LandingBuilder />} />
            <Route path="form" element={<FormBuilder />} />
            <Route path="tickets" element={<Tickets />} />
            <Route path="participants" element={<Participants />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
