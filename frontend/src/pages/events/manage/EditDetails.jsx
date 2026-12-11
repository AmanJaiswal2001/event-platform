import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import api, { errorDetails, errorMessage } from '../../../lib/api';
import { eventToValues, validateEventValues } from '../../../lib/eventForm';
import { Alert, Button, Card, Input } from '../../../components/ui';
import { BasicsFields, MediaContactFields, WhenWhereFields, makeSetValue } from '../../../components/event/EventFields';

export default function EditDetails() {
  const { event, setEvent } = useOutletContext();
  const [values, setValues] = useState(() => eventToValues(event));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);
  const setValue = makeSetValue(setValues, setErrors);

  async function save(e) {
    e.preventDefault();
    const errs = validateEventValues(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setMessage({ type: 'error', text: 'Please fix the highlighted fields.' });
      return;
    }
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const { data } = await api.put(`/events/${event._id}`, values);
      setEvent(data.event);
      setMessage({ type: 'success', text: 'Event details saved.' });
    } catch (err) {
      setErrors(errorDetails(err));
      setMessage({ type: 'error', text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} noValidate className="space-y-6">
      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">Basic details</h2>
        <BasicsFields values={values} errors={errors} setValue={setValue} />
        <Input
          className="mt-4"
          label="Public URL"
          value={values.slug}
          onChange={(e) => setValue('slug', e.target.value.toLowerCase())}
          error={errors.slug}
          hint={`${window.location.origin}/event/${values.slug || '...'}`}
        />
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">Date, time & venue</h2>
        <WhenWhereFields values={values} errors={errors} setValue={setValue} />
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">Media & contact</h2>
        <MediaContactFields values={values} errors={errors} setValue={setValue} />
      </Card>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        {message.text && <Alert type={message.type} className="mr-auto">{message.text}</Alert>}
        <Button type="submit" loading={saving}>
          Save details
        </Button>
      </div>
    </form>
  );
}
