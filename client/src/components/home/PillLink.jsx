import { Link } from 'react-router-dom';

const TONES = {
  light: { base: 'bg-white text-black hover:text-white', sweep: 'bg-signal' },
  outline: { base: 'border border-white text-white hover:text-black', sweep: 'bg-white' },
};

export default function PillLink({ to, tone = 'light', className = '', children }) {
  const t = TONES[tone];
  return (
    <Link
      to={to}
      className={`group relative inline-flex items-center gap-2 overflow-hidden rounded-full px-6 py-3 t-caption transition-colors duration-300 ${t.base} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-0 origin-left scale-x-0 transition-transform duration-500 ease-linea group-hover:scale-x-100 ${t.sweep}`}
      />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </Link>
  );
}