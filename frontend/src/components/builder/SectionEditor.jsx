import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import ImageUpload from '../ImageUpload';
import { Button, Input, Textarea } from '../ui';

/*
 * Editing UI for the content of each landing page section type.
 * Each editor receives `content` and calls `onChange(newContent)`.
 */

/** Generic editor for "list of items" sections (schedule, speakers, sponsors, faqs) */
function ItemListEditor({ items = [], onChange, fields, newItem, addLabel }) {
  const update = (index, key, value) => onChange(items.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  const remove = (index) => onChange(items.filter((_, i) => i !== index));
  const move = (index, dir) => {
    const next = [...items];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">#{index + 1}</span>
            <div className="flex gap-1">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="rounded p-1 hover:bg-slate-200 disabled:opacity-30" aria-label="Move up">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1} className="rounded p-1 hover:bg-slate-200 disabled:opacity-30" aria-label="Move down">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => remove(index)} className="rounded p-1 text-red-600 hover:bg-red-50" aria-label="Remove">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          {fields.map((f) =>
            f.type === 'image' ? (
              <div key={f.key} className="w-28">
                <ImageUpload label={f.label} value={item[f.key]} onChange={(v) => update(index, f.key, v)} aspect="aspect-square" />
              </div>
            ) : f.type === 'textarea' ? (
              <Textarea key={f.key} label={f.label} rows={2} value={item[f.key] || ''} onChange={(e) => update(index, f.key, e.target.value)} placeholder={f.placeholder} />
            ) : (
              <Input key={f.key} label={f.label} value={item[f.key] || ''} onChange={(e) => update(index, f.key, e.target.value)} placeholder={f.placeholder} />
            )
          )}
        </div>
      ))}
      <Button variant="secondary" size="sm" onClick={() => onChange([...items, { ...newItem }])}>
        <Plus className="h-4 w-4" /> {addLabel}
      </Button>
    </div>
  );
}

const LIST_CONFIG = {
  schedule: {
    addLabel: 'Add agenda item',
    newItem: { time: '', title: '', description: '' },
    fields: [
      { key: 'time', label: 'Time', placeholder: '10:00 AM' },
      { key: 'title', label: 'Title', placeholder: 'Opening keynote' },
      { key: 'description', label: 'Description', type: 'textarea' },
    ],
  },
  speakers: {
    addLabel: 'Add speaker',
    newItem: { name: '', role: '', photo: '', bio: '' },
    fields: [
      { key: 'photo', label: 'Photo', type: 'image' },
      { key: 'name', label: 'Name' },
      { key: 'role', label: 'Role / Company', placeholder: 'CTO, Acme Inc.' },
      { key: 'bio', label: 'Short bio', type: 'textarea' },
    ],
  },
  sponsors: {
    addLabel: 'Add sponsor',
    newItem: { name: '', logo: '', url: '' },
    fields: [
      { key: 'logo', label: 'Logo', type: 'image' },
      { key: 'name', label: 'Name' },
      { key: 'url', label: 'Website', placeholder: 'https://...' },
    ],
  },
  faqs: {
    addLabel: 'Add question',
    newItem: { question: '', answer: '' },
    fields: [
      { key: 'question', label: 'Question' },
      { key: 'answer', label: 'Answer', type: 'textarea' },
    ],
  },
};

function GalleryEditor({ content, onChange }) {
  const images = content.images || [];
  return (
    <div className="grid grid-cols-3 gap-2">
      {images.map((src, i) => (
        <ImageUpload
          key={src + i}
          value={src}
          aspect="aspect-square"
          onChange={(v) => onChange({ images: v ? images.map((img, j) => (j === i ? v : img)) : images.filter((_, j) => j !== i) })}
        />
      ))}
      {images.length < 12 && (
        <ImageUpload key={images.length} value="" aspect="aspect-square" onChange={(v) => v && onChange({ images: [...images, v] })} />
      )}
    </div>
  );
}

export default function SectionEditor({ section, onChange }) {
  const content = section.content || {};
  const set = (patch) => onChange({ ...content, ...patch });

  if (LIST_CONFIG[section.type]) {
    const config = LIST_CONFIG[section.type];
    return <ItemListEditor items={content.items} onChange={(items) => set({ items })} {...config} />;
  }

  switch (section.type) {
    case 'about':
      return <Textarea label="Text" rows={6} value={content.text || ''} onChange={(e) => set({ text: e.target.value })} hint="Leave an empty line between paragraphs." />;
    case 'venue':
      return (
        <div className="space-y-3">
          <Textarea label="Address" rows={2} value={content.address || ''} onChange={(e) => set({ address: e.target.value })} />
          <Input label="Google Maps link" value={content.mapUrl || ''} onChange={(e) => set({ mapUrl: e.target.value })} placeholder="https://maps.google.com/..." />
          <Textarea label="Notes (parking, directions...)" rows={2} value={content.notes || ''} onChange={(e) => set({ notes: e.target.value })} />
        </div>
      );
    case 'contact':
      return (
        <div className="space-y-3">
          <Input label="Email" value={content.email || ''} onChange={(e) => set({ email: e.target.value })} />
          <Input label="Phone" value={content.phone || ''} onChange={(e) => set({ phone: e.target.value })} />
          <Textarea label="Message" rows={2} value={content.text || ''} onChange={(e) => set({ text: e.target.value })} placeholder="Have questions? Reach out!" />
        </div>
      );
    case 'gallery':
      return <GalleryEditor content={content} onChange={onChange} />;
    default:
      return null;
  }
}
