import { EVENT_CATEGORIES } from '../../lib/constants';
import ImageUpload from '../ImageUpload';
import { Input, Select, Textarea } from '../ui';

/*
 * Event details form, split into three groups so the "create event" wizard
 * can show one group per step, and the "edit details" page can show all.
 * Every group gets: values, errors, setValue(path, value).
 */

export function BasicsFields({ values, errors, setValue }) {
  return (
    <div className="space-y-4">
      <Input label="Event name" required name="name" value={values.name} onChange={(e) => setValue('name', e.target.value)} error={errors.name} placeholder="TechFest 2027" />
      <Select label="Category" name="category" value={values.category} onChange={(e) => setValue('category', e.target.value)} options={EVENT_CATEGORIES} />
      <Textarea
        label="Description"
        required
        name="description"
        rows={5}
        value={values.description}
        onChange={(e) => setValue('description', e.target.value)}
        error={errors.description}
        placeholder="What is the event about? Who should attend?"
      />
    </div>
  );
}

export function WhenWhereFields({ values, errors, setValue }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Date" required type="date" name="date" value={values.date} onChange={(e) => setValue('date', e.target.value)} error={errors.date} />
        <Input label="Start time" required type="time" name="startTime" value={values.startTime} onChange={(e) => setValue('startTime', e.target.value)} error={errors.startTime} />
        <Input label="End time" required type="time" name="endTime" value={values.endTime} onChange={(e) => setValue('endTime', e.target.value)} error={errors.endTime} />
      </div>

      <div>
        <p className="mb-1 text-sm font-medium text-slate-700">Event type</p>
        <div className="grid grid-cols-2 gap-2">
          {['offline', 'online'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setValue('mode', mode)}
              className={`rounded-lg border-2 px-4 py-2 text-sm font-medium capitalize ${
                values.mode === mode ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600'
              }`}
            >
              {mode === 'offline' ? 'In person' : 'Online'}
            </button>
          ))}
        </div>
      </div>

      {values.mode === 'offline' ? (
        <Textarea label="Venue / location" required name="venue" rows={2} value={values.venue} onChange={(e) => setValue('venue', e.target.value)} error={errors.venue} placeholder="Main Auditorium, ABC College, Pune" />
      ) : (
        <Input
          label="Online meeting link"
          name="onlineLink"
          value={values.onlineLink}
          onChange={(e) => setValue('onlineLink', e.target.value)}
          hint="Only shown to registered participants."
          placeholder="https://meet.google.com/..."
        />
      )}
    </div>
  );
}

export function MediaContactFields({ values, errors, setValue }) {
  const images = values.images || [];
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <ImageUpload label="Event banner" value={values.banner} onChange={(v) => setValue('banner', v)} aspect="aspect-[3/1]" hint="Wide image, e.g. 1500×500" />
        <ImageUpload label="Event logo" value={values.logo} onChange={(v) => setValue('logo', v)} aspect="aspect-square" />
      </div>

      <div>
        <p className="mb-1 text-sm font-medium text-slate-700">More event photos (optional)</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {images.map((src, i) => (
            <div key={src} className="relative">
              <ImageUpload value={src} aspect="aspect-square" onChange={() => setValue('images', images.filter((_, j) => j !== i))} />
            </div>
          ))}
          {images.length < 10 && (
            <ImageUpload key={images.length} value="" aspect="aspect-square" onChange={(v) => v && setValue('images', [...images, v])} />
          )}
        </div>
      </div>

      <Input label="Promo video link (optional)" name="videoUrl" value={values.videoUrl} onChange={(e) => setValue('videoUrl', e.target.value)} error={errors.videoUrl} placeholder="https://youtube.com/watch?v=..." />

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-slate-800">Organizer details</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input label="Name" value={values.organizer.name} onChange={(e) => setValue('organizer.name', e.target.value)} />
          <Input label="Email" value={values.organizer.email} onChange={(e) => setValue('organizer.email', e.target.value)} error={errors['organizer.email']} />
          <Input label="Phone" value={values.organizer.phone} onChange={(e) => setValue('organizer.phone', e.target.value)} />
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-slate-800">Public contact information</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Contact email" name="contactEmail" value={values.contactEmail} onChange={(e) => setValue('contactEmail', e.target.value)} error={errors.contactEmail} />
          <Input label="Contact phone" name="contactPhone" value={values.contactPhone} onChange={(e) => setValue('contactPhone', e.target.value)} />
        </div>
      </fieldset>
    </div>
  );
}

/** Hook-like helper: returns a setter that supports "organizer.email" paths */
export function makeSetValue(setValues, setErrors) {
  return (path, value) => {
    setValues((prev) => {
      if (!path.includes('.')) return { ...prev, [path]: value };
      const [parent, child] = path.split('.');
      return { ...prev, [parent]: { ...prev[parent], [child]: value } };
    });
    setErrors((prev) => (prev[path] ? { ...prev, [path]: '' } : prev));
  };
}

