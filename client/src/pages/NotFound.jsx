import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-burgundy">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <Link to="/" className="underline underline-offset-4">Back to home</Link>
    </main>
  );
}