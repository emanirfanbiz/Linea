import { forwardRef, useId } from 'react';
import { ChevronIcon } from '../icons.jsx';

// Floating-label fields (M8, M18): the label moves up when focused or filled,
// a gold line draws left to right under the field, and an error shakes once.
// Labels move with transform only. The text is always plain text.

const controlClass =
  'peer block w-full rounded-none border border-black/25 bg-white px-4 pb-2 pt-6 text-base sm:text-[15px] leading-6 text-black  outline-none transition-colors duration-300 ease-linea placeholder:text-transparent hover:border-black/50 focus:border-black aria-[invalid=true]:border-signal';

const labelClass =
  'pointer-events-none absolute left-4 top-4 origin-left text-[15px] leading-6 text-neutral-600 transition-transform duration-300 ease-linea';
const labelFloating =
  'peer-focus:-translate-y-3 peer-focus:scale-[0.73] peer-[:not(:placeholder-shown)]:-translate-y-3 peer-[:not(:placeholder-shown)]:scale-[0.73]';
const labelFloated = '-translate-y-3 scale-[0.73]';

function Shell({ id, label, error, hint, className, alwaysFloated, children }) {
  return (
    <div className={className}>
      <div className={`relative ${error ? 'shake-once' : ''}`}>
        {children}
        <label htmlFor={id} className={`${labelClass} ${alwaysFloated ? labelFloated : labelFloating}`}>
          {label}
        </label>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-gold transition-transform duration-300 ease-linea peer-focus:scale-x-100"
        />
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-[13px] text-signal">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-neutral-600">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

const Input = forwardRef(function Input(
  { label, error, hint, as = 'input', id: idProp, className = '', ...rest },
  ref
) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const Control = as === 'textarea' ? 'textarea' : 'input';

  return (
    <Shell id={id} label={label} error={error} hint={hint} className={className}>
      <Control
        ref={ref}
        id={id}
        placeholder=" "
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${controlClass} ${as === 'textarea' ? 'min-h-28 resize-y' : 'h-14'}`}
        {...rest}
      />
    </Shell>
  );
});

export default Input;

export const Select = forwardRef(function Select(
  { label, error, hint, id: idProp, className = '', children, ...rest },
  ref
) {
  const autoId = useId();
  const id = idProp ?? autoId;

  return (
    <Shell id={id} label={label} error={error} hint={hint} className={className} alwaysFloated>
      <select
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${controlClass} h-14 appearance-none pr-10`}
        {...rest}
      >
        {children}
      </select>
      <ChevronIcon
        width={16}
        height={16}
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
      />
    </Shell>
  );
});
