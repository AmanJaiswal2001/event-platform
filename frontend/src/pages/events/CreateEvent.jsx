import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import api, { errorDetails, errorMessage } from '../../lib/api';
import { emptyEventValues, validateEventValues } from '../../lib/eventForm';
import { Alert, Button, Card } from '../../components/ui';
import { BasicsFields, MediaContactFields, WhenWhereFields, makeSetValue } from '../../components/event/EventFields';

const STEPS = [
  { title: 'Basics', description: 'Name, category & description', Fields: BasicsFields },
  { title: 'When & where', description: 'Date, time and venue', Fields: WhenWhereFields },
  { title: 'Media & contact', description: 'Banner, logo, organizer', Fields: MediaContactFields },
];

/** Step-by-step "create event" wizard */
export default function CreateEvent() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [values, setValues] = useState(emptyEventValues);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const setValue = makeSetValue(setValues, setErrors);

  const { Fields } = STEPS[step - 1];

  function next() {
    const errs = validateEventValues(values, step);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setStep((s) => s + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit() {
    const errs = validateEventValues(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setFormError('Some details are missing. Please check each step.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const { data } = await api.post('/events', values);
      navigate(`/events/${data.event._id}`, { state: { created: true } });
    } catch (err) {
      setErrors(errorDetails(err));
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Create a new event</h1>
      <p className="mb-6 text-sm text-slate-500">You can customize the landing page, form and tickets after this.</p>

      {/* Stepper */}
      <ol className="mb-6 grid grid-cols-3 gap-2">
        {STEPS.map((s, i) => {
          const n = i + 1;
          const done = n < step;
          const active = n === step;
          return (
            <li key={s.title} className="flex items-center gap-2">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                  done ? 'bg-emerald-500 text-white' : active ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : n}
              </span>
              <span className="hidden sm:block">
                <span className={`block text-sm font-medium ${active ? 'text-slate-900' : 'text-slate-500'}`}>{s.title}</span>
                <span className="block text-xs text-slate-400">{s.description}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <Card className="p-5 sm:p-6">
        <Fields values={values} errors={errors} setValue={setValue} />
        <Alert className="mt-4">{formError}</Alert>
        <div className="mt-6 flex justify-between border-t border-slate-100 pt-4">
          <Button variant="secondary" onClick={() => (step === 1 ? navigate(-1) : setStep((s) => s - 1))}>
            {step === 1 ? 'Cancel' : 'Back'}
          </Button>
          {step < STEPS.length ? (
            <Button onClick={next}>Continue</Button>
          ) : (
            <Button onClick={submit} loading={saving}>
              Create event
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
