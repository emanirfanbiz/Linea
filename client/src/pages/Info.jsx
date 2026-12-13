import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Layout from '../components/layout/Layout.jsx';
import NotFound from './NotFound.jsx';

// Footer pages. Placeholder copy: edit freely.
const PAGES = {
  'size-guide': {
    title: 'Size guide',
    body: [
      'Rings are sold in US sizes 5 to 9. To find yours, wrap a thin strip of paper around the base of the finger, mark where it overlaps and measure the length.',
      'Inner diameter by size: 5 is 15.7 mm, 6 is 16.5 mm, 7 is 17.3 mm, 8 is 18.2 mm and 9 is 18.9 mm. If you are between sizes, choose the larger one.',
    ],
  },
  'shipping-returns': {
    title: 'Shipping & returns',
    body: [
      'Shipping within the United States is a flat $8 on orders under $100 and free from $100.',
      'Returns are accepted within 30 days of delivery for unworn pieces. Gift wrap is complimentary.',
    ],
  },
  'our-story': {
    title: 'Our story',
    body: [
      'LINEA makes fine-line jewelry in gold vermeil and sterling silver, designed to be worn every day, stacked or alone.',
      'We keep the range small on purpose: four categories and pieces that sit close to the skin and catch the light.',
    ],
  },
  'materials-care': {
    title: 'Materials & care',
    body: [
      'Our gold pieces are 14k or 18k gold vermeil: a thick layer of gold over sterling silver 925.',
      'To keep them bright, remove them before swimming or showering, wipe with a soft dry cloth and store them apart from other pieces.',
    ],
  },
  credits: {
    title: 'Credits',
    body: ['Photographs are from Unsplash photographers. This site is a learning project and not a real store.'],
  },
};

export default function Info() {
  const { slug } = useParams();
  const page = Object.hasOwn(PAGES, slug) ? PAGES[slug] : null;

  useEffect(() => {
    if (page) document.title = `${page.title} | LINEA`;
  }, [page]);

  if (!page) return <NotFound />;

  return (
    <Layout headerVariant="solid">
      <article className="mx-auto max-w-2xl px-5 py-16 lg:py-24">
        <h1 className="t-display">{page.title}</h1>
        <div className="mt-8 space-y-5 text-[16px] leading-relaxed text-neutral-800">
          {page.body.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      </article>
    </Layout>
  );
}
