/**
 * Renders one registration form field based on its type.
 * Used on the public page and in the form builder preview.
 */
export default function DynamicField({ field, value, onChange, error, disabled }) {
  const id = `field-${field.key}`;
  const common = {
    id,
    name: field.key,
    disabled,
    className: `input ${error ? 'input-error' : ''}`,
    'aria-invalid': Boolean(error),
  };

  let control;
  switch (field.type) {
    case 'long_text':
      control = <textarea rows={3} placeholder={field.placeholder} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...common} />;
      break;
    case 'dropdown':
      control = (
        <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...common}>
          <option value="">{field.placeholder || 'Select an option'}</option>
          {field.options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
      break;
    case 'radio':
      control = (
        <div className="flex flex-wrap gap-x-4 gap-y-2" role="radiogroup" id={id}>
          {field.options.map((opt) => (
            <label key={opt} className="inline-flex items-center gap-2 text-sm">
              <input type="radio" name={field.key} value={opt} checked={value === opt} onChange={() => onChange(opt)} disabled={disabled} />
              {opt}
            </label>
          ))}
        </div>
      );
      break;
    case 'checkbox':
      // No options -> a single consent-style checkbox (true / false)
      if (!field.options.length) {
        control = (
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" id={id} checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} disabled={disabled} />
            {field.placeholder || 'Yes'}
          </label>
        );
      } else {
        const selected = Array.isArray(value) ? value : [];
        const toggle = (opt) => onChange(selected.includes(opt) ? selected.filter((v) => v !== opt) : [...selected, opt]);
        control = (
          <div className="flex flex-wrap gap-x-4 gap-y-2" id={id}>
            {field.options.map((opt) => (
              <label key={opt} className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={selected.includes(opt)} onChange={() => toggle(opt)} disabled={disabled} />
                {opt}
              </label>
            ))}
          </div>
        );
      }
      break;
    default: {
      const inputType = { email: 'email', phone: 'tel', number: 'number', date: 'date' }[field.type] || 'text';
      control = (
        <input
          type={inputType}
          placeholder={field.placeholder}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          {...common}
        />
      );
    }
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {field.label}
        {field.required && <span className="text-red-500"> *</span>}
      </label>
      {control}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
