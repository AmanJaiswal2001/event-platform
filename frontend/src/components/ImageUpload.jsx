import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { assetUrl, errorMessage, uploadImage } from '../lib/api';
import { Spinner } from './ui';

/**
 * Uploads an image right away and reports the stored URL through onChange.
 * `aspect` controls the preview box shape, e.g. "aspect-[3/1]" for banners.
 */
export default function ImageUpload({ label, value, onChange, aspect = 'aspect-video', hint }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same file
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Please choose an image file');
    if (file.size > 5 * 1024 * 1024) return setError('Image must be smaller than 5 MB');

    setError('');
    setUploading(true);
    try {
      onChange(await uploadImage(file));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      {label && <p className="mb-1 text-sm font-medium text-slate-700">{label}</p>}
      <div
        className={`relative flex ${aspect} w-full items-center justify-center overflow-hidden rounded-lg border-2 border-dashed
          border-slate-300 bg-slate-50 transition hover:border-brand-500`}
      >
        {value ? (
          <>
            <img src={assetUrl(value)} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-slate-700 shadow hover:bg-white"
              aria-label="Remove image"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-1 text-sm text-slate-500"
            disabled={uploading}
          >
            {uploading ? <Spinner /> : <ImagePlus className="h-6 w-6" />}
            {uploading ? 'Uploading...' : 'Click to upload'}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
