import { Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';

import PageTransition from './components/motion/PageTransition.jsx';

import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import AdminApp from './pages/admin/AdminApp.jsx';
import NotFound from './pages/NotFound.jsx';

const Styleguide = lazy(() => import('./pages/Styleguide.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const CheckoutPay = lazy(() => import('./pages/CheckoutPay.jsx'));
const Order = lazy(() => import('./pages/Order.jsx'));
const Info = lazy(() => import('./pages/Info.jsx'));

export default function App() {
  return (
    <PageTransition>
      {(location) => (
        <Suspense fallback={null}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:slug" element={<Product />} />
            <Route path="/styleguide" element={<Styleguide />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/checkout/pay/:token" element={<CheckoutPay />} />
            <Route path="/order/:token" element={<Order />} />
            <Route path="/info/:slug" element={<Info />} />
            <Route path="/admin/*" element={<AdminApp />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      )}
    </PageTransition>
  );
}
