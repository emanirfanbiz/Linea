import { Link } from 'react-router-dom';

export default function Wordmark({ className = '' }) {
  return (
    <Link
      to="/"
      aria-label="LINEA home"
      className={`text-[1.65rem] font-extrabold leading-none tracking-tight ${className}`}
    >
      LINEA
    </Link>
  );
}
