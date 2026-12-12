import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function SearchIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );
}

const STYLES = {
  // desktop header: underlined field, like the prototype
  header: {
    form: 'flex items-center gap-2 border-b border-white/60 pb-1 transition-colors duration-300 focus-within:border-gold',
    input: 'w-36 bg-transparent text-[13.5px] text-white placeholder:text-white/70 xl:w-44',
  },
  // mobile drawer: pill field, 16px text so iPhone Safari does not zoom
  drawer: {
    form: 'flex items-center gap-3 rounded-full border border-white/30 px-4 py-2.5 transition-colors duration-300 focus-within:border-gold',
    input: 'w-full bg-transparent text-base text-white placeholder:text-white/60',
  },
};

// Sends the visitor to /shop?q=<text>. The /shop page and the server-side
// `q` filter arrive in Phase 5, so for now the search lands on NotFound.
export default function SearchBar({ variant = 'header', onDone, className = '' }) {
  const [value, setValue] = useState('');
  const navigate = useNavigate();
  const id = useId();
  const s = STYLES[variant];

  function handleSubmit(e) {
    e.preventDefault();
    const q = value.trim().slice(0, 60);
    if (!q) return;
    navigate(`/shop?q=${encodeURIComponent(q)}`);
    setValue('');
    onDone?.();
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={`${s.form} ${className}`}>
      <button type="submit" aria-label="Search" className="shrink-0">
        <SearchIcon />
      </button>
      <label htmlFor={id} className="sr-only">
        Search jewelry
      </label>
      <input
        id={id}
        type="search"
        name="q"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={60}
        placeholder="Search"
        autoComplete="off"
        className={`${s.input} [&::-webkit-search-cancel-button]:appearance-none`}
      />
    </form>
  );
}