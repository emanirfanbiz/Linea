import Header from './Header.jsx';
import Footer from './Footer.jsx';
import { useCart } from '../../context/cartContext.js';

// Wraps every public page. headerVariant="transparent" lets a cover image sit
// behind the header (the page then handles its own top spacing);
// "solid" pushes the content below the header.
export default function Layout({ headerVariant = 'solid', children }) {
  const { count, openBag } = useCart();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-white focus:px-4 focus:py-3 focus:text-black"
      >
        Skip to content
      </a>
      <Header variant={headerVariant} bagCount={count} onBagClick={openBag} />
      <main id="main" className={headerVariant === 'solid' ? 'pt-[var(--header-h)]' : ''}>
        {children}
      </main>
      <Footer />
    </>
  );
}
