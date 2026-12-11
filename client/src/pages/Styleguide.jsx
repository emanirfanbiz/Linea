import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/layout/Layout.jsx';
import Button from '../components/ui/Button.jsx';
import Input, { Select } from '../components/ui/Input.jsx';
import Badge, { StockBadge } from '../components/ui/Badge.jsx';
import Skeleton, { ProductCardSkeleton } from '../components/ui/Skeleton.jsx';
import Accordion from '../components/ui/Accordion.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import TextReveal from '../components/motion/TextReveal.jsx';
import Parallax from '../components/motion/Parallax.jsx';
import { CheckIcon } from '../components/icons.jsx';

const COLORS = [
  { name: 'Black', token: 'black', hex: '#0A0A0B', use: 'Header, primary buttons, text' },
  { name: 'Graphite', token: 'graphite', hex: '#1C1C1F', use: 'Cards on red, dark panels' },
  { name: 'Oxblood', token: 'oxblood', hex: '#2D070C', use: 'Contact and footer' },
  { name: 'Burgundy', token: 'burgundy', hex: '#4E0D18', use: 'Landing base, announcement bar' },
  { name: 'Crimson', token: 'crimson', hex: '#8E1B27', use: 'Hover fills, links on dark' },
  { name: 'Signal red', token: 'signal', hex: '#C8202F', use: 'Sale, badges, bag count, CTA hover' },
  { name: 'Rose tint', token: 'rose', hex: '#E9CFCF', use: 'Soft text on red, dividers' },
  { name: 'White', token: 'white', hex: '#FFFFFF', use: 'Canvas, cards, text on dark' },
  { name: 'Ash', token: 'ash', hex: '#F4F3F2', use: 'Product card background' },
  { name: 'Gold', token: 'gold', hex: '#D29D5E', use: 'Tiny details only' },
  { name: 'In stock green', token: 'instock', hex: '#1F6F4A', use: 'Stock text only (prototype screens)' },
];

const ACCORDION_ITEMS = [
  { id: 'materials', title: 'Materials & specifications', content: 'Placeholder: 18k gold vermeil over sterling silver 925. Hypoallergenic and nickel free.' },
  { id: 'care', title: 'Care & polish', content: 'Placeholder: keep dry, store apart, and polish gently with a soft cloth.' },
  { id: 'shipping', title: 'Shipping, returns & warranty', content: 'Placeholder: free shipping from $100, 30-day returns.' },
];

function Section({ title, children }) {
  return (
    <section className="border-t border-black/15 py-12">
      <h2 className="t-caption mb-8 text-signal">{title}</h2>
      {children}
    </section>
  );
}

export default function Styleguide() {
  const [form, setForm] = useState({ email: '', note: '' });
  const [showError, setShowError] = useState(false);

  // Hidden page: keep it out of search results.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex,nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  return (
    <Layout>
      <div className="mx-auto max-w-[1440px] px-5 pb-20 pt-12 lg:px-10">
        <p className="t-caption text-signal">Internal</p>
        <h1 className="t-display mt-3">Styleguide</h1>
        <p className="mt-4 max-w-xl text-neutral-700">
          Every component in the LINEA palette. This page is not linked from the site.
          Scroll to see the header hide and return, and use the links in the Motion section
          to play the burgundy page curtain.
        </p>

        <Section title="Colour">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {COLORS.map((c) => (
              <li key={c.token}>
                <div className="h-20 border border-black/15" style={{ background: `var(--color-${c.token})` }} />
                <p className="mt-2 text-[14px] font-semibold">{c.name}</p>
                <p className="font-mono text-[12px] text-neutral-600">{c.hex}</p>
                <p className="text-[13px] text-neutral-600">{c.use}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Typography">
          <div className="space-y-4">
            <p className="t-display">Display 54 / 600</p>
            <p className="t-heading">Heading 32 / 600</p>
            <p className="t-sub">Subheading 20 / 500</p>
            <p className="t-body max-w-xl">
              Body 15 / 1.6. Handcrafted fine-line pieces in gold vermeil and sterling silver,
              made to be worn every day.
            </p>
            <p className="t-caption">Caption 11 / 600 / uppercase / +0.14em</p>
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="primary">Add to bag</Button>
            <Button variant="signal">Checkout</Button>
            <Button variant="outline">Shop now</Button>
            <Button variant="outline">Subscribe</Button>
            <Button variant="primary" disabled>Disabled</Button>
            <Button as={Link} to="/" variant="outline">Link button</Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
          </div>
          <div data-surface="dark" className="mt-6 inline-block bg-burgundy p-6">
            <Button variant="light">Shop the collection</Button>
          </div>
        </Section>

        <Section title="Badges and stock">
          <div className="flex flex-wrap items-center gap-4">
            <Badge variant="sale">Sale</Badge>
            <Badge variant="outline">Trending</Badge>
            <div className="bg-ash p-3">
              <Badge variant="tag">Best seller</Badge>
            </div>
            <div className="bg-ash p-3">
              <Badge variant="low">Only 3 left</Badge>
            </div>
            <StockBadge tone="in" />
            <StockBadge tone="low">Only 4 left in size 7</StockBadge>
            <StockBadge tone="out" />
          </div>
        </Section>

        <Section title="Inputs">
          <div className="grid max-w-3xl gap-4 md:grid-cols-2">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={showError ? 'Enter a valid email address.' : undefined}
              hint={showError ? undefined : 'We only use it to reply.'}
            />
            <Select label="Topic" defaultValue="order">
              <option value="order">Order or delivery</option>
              <option value="sizing">Sizing</option>
              <option value="gifting">Gifting</option>
            </Select>
            <Input
              as="textarea"
              rows={4}
              label="Message"
              className="md:col-span-2"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </div>
          <div className="mt-4">
            <Button size="sm" variant="outline" onClick={() => setShowError((v) => !v)}>
              {showError ? 'Hide error state' : 'Show error state'}
            </Button>
          </div>
        </Section>

        <Section title="Skeleton">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
          <Skeleton className="mt-6 h-4 w-64" />
        </Section>

        <Section title="Accordion">
          <div className="max-w-xl">
            <Accordion items={ACCORDION_ITEMS} defaultOpen={['materials']} />
          </div>
        </Section>

        <Section title="Motion">
          <TextReveal as="h3" className="t-heading" text={'Four ways to\nwear gold.'} />

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Reveal key={i} delay={i * 0.08} className="flex h-32 items-center justify-center bg-ash text-[13px]">
                Reveal {i + 1}
              </Reveal>
            ))}
          </div>

          <Parallax from={-30} to={30} className="mt-8 overflow-hidden bg-graphite">
            <p className="py-16 text-center text-[clamp(3rem,10vw,7rem)] font-extrabold leading-none text-white">
              LINEA
            </p>
          </Parallax>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button as={Link} to="/" variant="primary">Curtain to home</Button>
            <Button as={Link} to="/this-page-does-not-exist" variant="outline">Curtain to 404</Button>
            <span className="inline-flex items-center gap-2 text-[13px] text-neutral-600">
              <CheckIcon width={16} height={16} /> Turn on your OS "reduce motion" setting to see the plain fades.
            </span>
          </div>
        </Section>
      </div>
    </Layout>
  );
}
