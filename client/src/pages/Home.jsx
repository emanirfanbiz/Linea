import { useEffect } from 'react';
import Layout from '../components/layout/Layout.jsx';
import Cover from '../components/home/Cover.jsx';
import Categories from '../components/home/Categories.jsx';
import Popular from '../components/home/Popular.jsx';
import Contact from '../components/home/Contact.jsx';

export default function Home() {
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