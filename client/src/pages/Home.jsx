
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import Layout from '../components/layout/Layout.jsx';
import Cover from '../components/home/Cover.jsx';
import Categories from '../components/home/Categories.jsx';
import Popular from '../components/home/Popular.jsx';
import Contact from '../components/home/Contact.jsx';

export default function Home() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;

    // Wait for the page curtain, then scroll to the section
    const timer = setTimeout(() => {
      document
        .getElementById(hash.slice(1))
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
    }, 900);

    return () => clearTimeout(timer);
  }, [hash]);

  useEffect(() => {
    document.title = 'LINEA | Fine lines. Everyday gold.';
  }, []);

  return (
    <Layout headerVariant="transparent">
      <div data-surface="dark" className="bg-burgundy text-white">
        <Cover />
        <Categories />
        <Popular />
      </div>
      <Contact />
    </Layout>
  );
}
