import { Link } from 'react-router-dom';
import Layout from '../components/layout/Layout.jsx';
import Button from '../components/ui/Button.jsx';

export default function NotFound() {
  return (
    <Layout>
      <section className="mx-auto flex min-h-[60vh] max-w-[1440px] flex-col items-start justify-center gap-6 px-5 lg:px-10">
        <p className="t-caption text-signal">404</p>
        <h1 className="t-display">Page not found</h1>
        <p className="max-w-md text-neutral-700">
          This page does not exist, or it has moved. Head back to the start and keep browsing.
        </p>
        <Button as={Link} to="/" variant="outline">
          Back to home
        </Button>
      </section>
    </Layout>
  );
}
