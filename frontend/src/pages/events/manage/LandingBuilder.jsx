import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Eye, EyeOff, GripVertical, Plus, Trash2, X } from 'lucide-react';
import api, { errorMessage } from '../../../lib/api';
import { FONTS, SECTION_TYPES, TEMPLATES } from '../../../lib/constants';
import { uid } from '../../../lib/format';
import { Alert, Button, Card, Input, Select } from '../../../components/ui';
import SectionEditor from '../../../components/builder/SectionEditor';
import EventLandingPage from '../../../components/landing/EventLandingPage';

const clone = (obj) => JSON.parse(JSON.stringify(obj));

/** Moves the item at `from` to position `to` in a new array */
function moveItem(list, from, to) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export default function LandingBuilder() {
  const { event, setEvent } = useOutletContext();
  const [landing, setLanding] = useState(() => clone(event.landing));
  const [openKey, setOpenKey] = useState(null); // which section editor is expanded
  const [dragIndex, setDragIndex] = useState(null);
  const [newType, setNewType] = useState('schedule');
  const [mobileView, setMobileView] = useState('edit');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [dirty, setDirty] = useState(false);

  // Every change goes through here so we know there are unsaved edits
  const update = (patch) => {
    setLanding((l) => ({ ...l, ...patch }));
    setDirty(true);
    setMessage({ type: '', text: '' });
  };
  const setTheme = (key, value) => update({ theme: { ...landing.theme, [key]: value } });

  // ---------- sections ----------
  const sections = landing.sections;
  const setSections = (next) => update({ sections: next });
  const updateSection = (key, patch) => setSections(sections.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const removeSection = (key) => setSections(sections.filter((s) => s.key !== key));
  const moveSection = (index, dir) => {
    const target = index + dir;
    if (target >= 0 && target < sections.length) setSections(moveItem(sections, index, target));
  };
  const addSection = () => {
    const def = SECTION_TYPES.find((t) => t.type === newType);
    const section = { key: `${def.type}-${uid()}`, type: def.type, title: def.label, visible: true, content: clone(def.content) };
    setSections([...sections, section]);
    setOpenKey(section.key);
  };

  // ---------- highlights ----------
  const highlights = landing.highlights;
  const setHighlight = (i, value) => update({ highlights: highlights.map((h, j) => (j === i ? value : h)) });

  async function save() {
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const payload = { ...landing, highlights: landing.highlights.map((h) => h.trim()).filter(Boolean) };
      const { data } = await api.put(`/events/${event._id}/landing`, payload);
      setEvent(data.event);
      setLanding(clone(data.event.landing));
      setDirty(false);
      setMessage({ type: 'success', text: 'Landing page saved.' });
    } catch (err) {
      setMessage({ type: 'error', text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  const editor = (
    <div className="space-y-5">
      {/* Template */}
      <Card className="p-4">
        <h3 className="mb-3 text-sm font-semibold">Template</h3>
        <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => update({ template: t.value })}
              className={`rounded-lg border-2 p-3 text-left ${landing.template === t.value ? 'border-brand-600 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}
            >
              <p className="text-sm font-semibold">{t.label}</p>
              <p className="text-xs text-slate-500">{t.description}</p>
            </button>
          ))}
        </div>
      </Card>

      {/* Appearance */}
      <Card className="space-y-3 p-4">
        <h3 className="text-sm font-semibold">Colors & font</h3>
        <div className="grid grid-cols-3 gap-3">
          {[
            ['primaryColor', 'Accent'],
            ['backgroundColor', 'Background'],
            ['textColor', 'Text'],
          ].map(([key, label]) => (
            <label key={key} className="text-xs font-medium text-slate-600">
              {label}
              <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-300 p-1.5">
                <input type="color" value={landing.theme[key]} onChange={(e) => setTheme(key, e.target.value)} className="h-7 w-8 cursor-pointer rounded border-0 bg-transparent p-0" />
                <span className="font-mono text-xs">{landing.theme[key]}</span>
              </div>
            </label>
          ))}
        </div>
        <Select label="Font" value={landing.theme.fontFamily} onChange={(e) => setTheme('fontFamily', e.target.value)} options={FONTS} />
      </Card>

      {/* Hero */}
      <Card className="space-y-3 p-4">
        <h3 className="text-sm font-semibold">Header</h3>
        <Input label="Page heading" value={landing.heading} onChange={(e) => update({ heading: e.target.value })} placeholder={event.name} maxLength={150} />
        <Input label="Sub-heading" value={landing.subheading} onChange={(e) => update({ subheading: e.target.value })} maxLength={300} />
        <div>
          <p className="mb-1 text-sm font-medium text-slate-700">Highlights</p>
          <div className="space-y-2">
            {highlights.map((h, i) => (
              <div key={i} className="flex gap-2">
                <input className="input" value={h} onChange={(e) => setHighlight(i, e.target.value)} placeholder="e.g. Free lunch & swag" maxLength={150} />
                <button type="button" onClick={() => update({ highlights: highlights.filter((_, j) => j !== i) })} className="rounded p-2 text-slate-400 hover:bg-slate-100" aria-label="Remove highlight">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => update({ highlights: [...highlights, ''] })}>
              <Plus className="h-4 w-4" /> Add highlight
            </Button>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Banner and logo are set in <Link to="../details" className="text-brand-600 underline">Details</Link>.
        </p>
      </Card>

      {/* Sections */}
      <Card className="p-4">
        <h3 className="mb-1 text-sm font-semibold">Sections</h3>
        <p className="mb-3 text-xs text-slate-500">Drag to reorder, or use the arrows.</p>
        <div className="space-y-2">
          {sections.map((section, index) => {
            const open = openKey === section.key;
            return (
              <div
                key={section.key}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== index) setSections(moveItem(sections, dragIndex, index));
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`rounded-lg border bg-white ${dragIndex === index ? 'opacity-40' : ''} ${open ? 'border-brand-300' : 'border-slate-200'}`}
              >
                <div className="flex items-center gap-1 p-2">
                  <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-slate-400" />
                  <button type="button" onClick={() => setOpenKey(open ? null : section.key)} className="flex flex-1 items-center gap-1 truncate text-left text-sm font-medium">
                    {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <span className={section.visible ? '' : 'text-slate-400 line-through'}>{section.title || section.type}</span>
                  </button>
                  <button type="button" onClick={() => moveSection(index, -1)} disabled={index === 0} className="rounded p-1 hover:bg-slate-100 disabled:opacity-30" aria-label="Move up">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => moveSection(index, 1)} disabled={index === sections.length - 1} className="rounded p-1 hover:bg-slate-100 disabled:opacity-30" aria-label="Move down">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => updateSection(section.key, { visible: !section.visible })} className="rounded p-1 hover:bg-slate-100" title={section.visible ? 'Hide' : 'Show'}>
                    {section.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-slate-400" />}
                  </button>
                  <button type="button" onClick={() => removeSection(section.key)} className="rounded p-1 text-red-500 hover:bg-red-50" aria-label="Delete section">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {open && (
                  <div className="space-y-3 border-t border-slate-100 p-3">
                    <Input label="Section title" value={section.title} onChange={(e) => updateSection(section.key, { title: e.target.value })} />
                    <SectionEditor section={section} onChange={(content) => updateSection(section.key, { content })} />
                  </div>
                )}
              </div>
            );
          })}
          {!sections.length && <p className="py-4 text-center text-sm text-slate-500">No sections. Add one below.</p>}
        </div>

        <div className="mt-3 flex gap-2">
          <select className="input" value={newType} onChange={(e) => setNewType(e.target.value)} aria-label="Section type">
            {SECTION_TYPES.map((t) => (
              <option key={t.type} value={t.type}>
                {t.label}
              </option>
            ))}
          </select>
          <Button variant="secondary" onClick={addSection} className="shrink-0">
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>
      </Card>
    </div>
  );

  const preview = (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
      <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-100 px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        <span className="ml-2 truncate text-xs text-slate-500">/event/{event.slug}</span>
      </div>
      <div className="max-h-[calc(100vh-180px)] overflow-y-auto">
        <EventLandingPage event={{ ...event, landing }} preview />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-slate-300 bg-white p-0.5 lg:hidden">
          {['edit', 'preview'].map((v) => (
            <button key={v} type="button" onClick={() => setMobileView(v)} className={`rounded-md px-3 py-1 text-sm capitalize ${mobileView === v ? 'bg-brand-600 text-white' : 'text-slate-600'}`}>
              {v}
            </button>
          ))}
        </div>
        {message.text && <Alert type={message.type}>{message.text}</Alert>}
        <div className="ml-auto flex items-center gap-2">
          {dirty && <span className="text-xs text-amber-600">Unsaved changes</span>}
          <Button onClick={save} loading={saving} disabled={!dirty}>
            Save landing page
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className={mobileView === 'edit' ? '' : 'hidden lg:block'}>{editor}</div>
        <div className={`lg:sticky lg:top-20 lg:self-start ${mobileView === 'preview' ? '' : 'hidden lg:block'}`}>{preview}</div>
      </div>
    </div>
  );
}
