import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ArrowDown, ArrowUp, Lock, Plus, Trash2 } from 'lucide-react';
import api, { errorMessage } from '../../../lib/api';
import { FIELD_TYPES, OPTION_FIELD_TYPES, PRESET_FIELDS } from '../../../lib/constants';
import { validateAnswers } from '../../../lib/formValidation';
import { Alert, Button, Card, Input, Select, Toggle } from '../../../components/ui';
import DynamicField from '../../../components/landing/DynamicField';

/** "Year of Study" -> "year_of_study", made unique against existing keys */
function makeKey(label, fields) {
  const base = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'field';
  let key = base;
  let n = 2;
  while (fields.some((f) => f.key === key)) key = `${base}_${n++}`;
  return key;
}

/** Client-side checks before saving the form definition */
function checkFields(fields) {
  for (const f of fields) {
    if (!f.label.trim()) return 'Every field needs a label';
    if ((f.type === 'dropdown' || f.type === 'radio') && f.options.length === 0) return `"${f.label}" needs at least one option`;
    if (f.min != null && f.max != null && f.min > f.max) return `"${f.label}": min is greater than max`;
  }
  return '';
}

function FieldEditor({ field, index, count, onChange, onMove, onRemove }) {
  const hasOptions = OPTION_FIELD_TYPES.includes(field.type);
  const hasRange = ['short_text', 'long_text', 'number'].includes(field.type);
  const toNum = (v) => (v === '' ? null : Number(v));

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-400">#{index + 1}</span>
        {field.locked && (
          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">
            <Lock className="h-3 w-3" /> Always collected
          </span>
        )}
        <div className="ml-auto flex gap-1">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} className="rounded p-1 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">
            <ArrowUp className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} className="rounded p-1 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">
            <ArrowDown className="h-4 w-4" />
          </button>
          {!field.locked && (
            <button type="button" onClick={onRemove} className="rounded p-1 text-red-500 hover:bg-red-50" aria-label="Remove field">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Label" value={field.label} onChange={(e) => onChange({ label: e.target.value })} maxLength={100} />
        <Select
          label="Type"
          value={field.type}
          disabled={field.locked}
          onChange={(e) => onChange({ type: e.target.value, options: OPTION_FIELD_TYPES.includes(e.target.value) ? field.options : [] })}
          options={FIELD_TYPES}
        />
      </div>

      <Input
        label={field.type === 'checkbox' && !field.options.length ? 'Checkbox text' : 'Placeholder'}
        value={field.placeholder || ''}
        onChange={(e) => onChange({ placeholder: e.target.value })}
        placeholder={field.type === 'checkbox' ? 'I agree to the terms' : ''}
      />

      {hasOptions && (
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Options (one per line)</label>
          <textarea
            className="input"
            rows={3}
            value={field.optionsText ?? field.options.join('\n')}
            onChange={(e) =>
              onChange({
                optionsText: e.target.value,
                options: [...new Set(e.target.value.split('\n').map((o) => o.trim()).filter(Boolean))],
              })
            }
          />
          {field.type === 'checkbox' && <p className="mt-1 text-xs text-slate-500">Leave empty for a single "I agree" checkbox.</p>}
        </div>
      )}

      {hasRange && (
        <div className="grid grid-cols-2 gap-3">
          <Input label={field.type === 'number' ? 'Min value' : 'Min length'} type="number" value={field.min ?? ''} onChange={(e) => onChange({ min: toNum(e.target.value) })} />
          <Input label={field.type === 'number' ? 'Max value' : 'Max length'} type="number" value={field.max ?? ''} onChange={(e) => onChange({ max: toNum(e.target.value) })} />
        </div>
      )}

      {!field.locked && <Toggle checked={field.required} onChange={(required) => onChange({ required })} label="Required" />}
    </Card>
  );
}

export default function FormBuilder() {
  const { event, setEvent } = useOutletContext();
  const [fields, setFields] = useState(() => event.formFields.map((f) => ({ ...f })));
  const [newType, setNewType] = useState('short_text');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  // Preview state, to try out the validation
  const [previewValues, setPreviewValues] = useState({});
  const [previewErrors, setPreviewErrors] = useState({});

  const change = (next) => {
    setFields(next);
    setDirty(true);
    setMessage({ type: '', text: '' });
  };
  const updateField = (i, patch) => change(fields.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const moveField = (i, dir) => {
    const t = i + dir;
    if (t < 0 || t >= fields.length) return;
    const next = [...fields];
    [next[i], next[t]] = [next[t], next[i]];
    change(next);
  };

  const addField = (preset) => {
    const base = preset || { label: FIELD_TYPES.find((t) => t.value === newType).label, type: newType };
    const field = {
      key: makeKey(preset?.key || base.label, fields),
      label: base.label,
      type: base.type,
      required: false,
      placeholder: '',
      options: base.options || (['dropdown', 'radio'].includes(base.type) ? ['Option 1', 'Option 2'] : []),
      min: base.min ?? null,
      max: base.max ?? null,
    };
    change([...fields, field]);
  };

  async function save() {
    const problem = checkFields(fields);
    if (problem) return setMessage({ type: 'error', text: problem });

    setSaving(true);
    try {
      // optionsText is only a UI helper, don't send it
      const payload = fields.map(({ optionsText, locked, ...f }) => f);
      const { data } = await api.put(`/events/${event._id}/form`, { fields: payload });
      setEvent(data.event);
      setFields(data.event.formFields.map((f) => ({ ...f })));
      setDirty(false);
      setMessage({ type: 'success', text: 'Registration form saved.' });
    } catch (err) {
      setMessage({ type: 'error', text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  const unusedPresets = PRESET_FIELDS.filter((p) => !fields.some((f) => f.key === p.key));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {message.text && <Alert type={message.type}>{message.text}</Alert>}
        <div className="ml-auto flex items-center gap-2">
          {dirty && <span className="text-xs text-amber-600">Unsaved changes</span>}
          <Button onClick={save} loading={saving} disabled={!dirty}>
            Save form
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          {fields.map((field, i) => (
            <FieldEditor
              key={field.key}
              field={field}
              index={i}
              count={fields.length}
              onChange={(patch) => updateField(i, patch)}
              onMove={(dir) => moveField(i, dir)}
              onRemove={() => change(fields.filter((_, j) => j !== i))}
            />
          ))}

          <Card className="space-y-3 p-4">
            <h3 className="text-sm font-semibold">Add a field</h3>
            {unusedPresets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {unusedPresets.map((p) => (
                  <button key={p.key} type="button" onClick={() => addField(p)} className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium hover:border-brand-500 hover:text-brand-700">
                    + {p.label}
                  </button>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <select className="input" value={newType} onChange={(e) => setNewType(e.target.value)} aria-label="Field type">
                {FIELD_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <Button variant="secondary" onClick={() => addField()} className="shrink-0">
                <Plus className="h-4 w-4" /> Custom field
              </Button>
            </div>
          </Card>
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5">
            <h3 className="mb-1 font-semibold">Live preview</h3>
            <p className="mb-4 text-xs text-slate-500">Try filling it in to test the validation.</p>
            <form
              noValidate
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                setPreviewErrors(validateAnswers(fields, previewValues));
              }}
            >
              {fields.map((field) => (
                <DynamicField
                  key={field.key}
                  field={field}
                  value={previewValues[field.key]}
                  error={previewErrors[field.key]}
                  onChange={(v) => setPreviewValues((p) => ({ ...p, [field.key]: v }))}
                />
              ))}
              <Button type="submit" variant="secondary" className="w-full">
                Test validation
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
