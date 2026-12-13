import { Link, useParams } from 'react-router-dom';
import Layout from '../components/layout/Layout.jsx';
import Button from '../components/ui/Button.jsx';
import Accordion from '../components/ui/Accordion.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import Breadcrumb from '../components/shop/Breadcrumb.jsx';
import ProductGallery from '../components/product/ProductGallery.jsx';
import ProductInfo from '../components/product/ProductInfo.jsx';
import RelatedProducts from '../components/product/RelatedProducts.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useCart } from '../context/cartContext.js';
import { useProduct, useRelated } from '../hooks/useCatalog.js';
import { CATEGORIES, COLORS, STONES } from '../lib/catalog.js';

const wrap = 'mx-auto max-w-[1440px] px-5 pb-20 pt-6 lg:px-10';

function Message({ title, text, action }) {
  return (
    <section className="mx-auto flex min-h-[50vh] max-w-[1440px] flex-col items-start justify-center gap-4 px-5 lg:px-10">
      <h1 className="t-display">{title}</h1>
      <p className="max-w-md text-neutral-700">{text}</p>
      {action}
    </section>
  );
}

function LoadingSkeleton() {
  return (
    <div className={wrap} aria-busy="true" role="status" aria-label="Loading piece">
      <Skeleton className="h-4 w-56" />
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Skeleton className="aspect-[3/4] w-full" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-11 w-64" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  );
}

export default function Product() {
  const { slug } = useParams();
  const { status, product, retry } = useProduct(slug);
  const related = useRelated(product);
  const cart = useCart();
  const handleAdd = ({ product: item, size, quantity }) =>
    cart.add({ productId: item.id, variantId: size.id, quantity });

  usePageMeta({
    title: product ? product.name : status === 'notfound' ? 'Piece not found' : undefined,
    description: product ? product.description.slice(0, 155) : undefined,
  });

  let body;
  if (status === 'loading') {
    body = <LoadingSkeleton />;
  } else if (status === 'notfound') {
    body = (
      <Message
        title="Piece not found"
        text="This piece does not exist or is no longer available."
        action={
          <Button as={Link} to="/shop" variant="outline">
            Back to the shop
          </Button>
        }
      />
    );
  } else if (status === 'error' || !product) {
    body = (
      <Message
        title="We could not load this piece"
        text="Check your connection and try again."
        action={
          <Button variant="outline" onClick={retry}>
            Try again
          </Button>
        }
      />
    );
  } else {
    const category = CATEGORIES.find((c) => c.slug === product.category);
    const showStone = product.stone && product.stone !== 'none' && STONES[product.stone];
    const details = [
      {
        id: 'materials',
        title: 'Materials & specifications',
        content: (
          <ul className="space-y-1">
            <li>Material: {product.materialLabel}</li>
            {showStone && <li>Stone: {STONES[product.stone]}</li>}
            <li>Metal colour: {COLORS[product.color] ?? product.color}</li>
          </ul>
        ),
      },
      {
        id: 'care',
        title: 'Care & polish',
        content: 'Keep your piece dry and store it apart from other jewelry. After wearing, wipe it gently with a soft cloth.',
      },
      {
        id: 'shipping',
        title: 'Shipping & returns',
        content: 'Free shipping on orders $100+. Orders under $100 ship for a flat $8. Returns are accepted within 30 days.',
      },
    ];

    body = (
      <div className={wrap}>
        <Breadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: category?.name ?? 'Shop', to: `/shop?category=${product.category}` },
            { label: product.name },
          ]}
        />

        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
          <ProductGallery key={product.slug} images={product.images} name={product.name} />
          <ProductInfo key={product.slug} product={product} onAdd={handleAdd} />
        </div>

        <div className="mt-14 max-w-2xl">
          {product.description && <p className="mb-8 text-[15px] leading-relaxed">{product.description}</p>}
          <Accordion items={details} />
        </div>

        <RelatedProducts items={related} category={product.category} />
      </div>
    );
  }

  return <Layout>{body}</Layout>;
}
