
import { Routes, Route } from 'react-router-dom';

import PageTransition from './components/motion/PageTransition.jsx';

import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Styleguide from './pages/Styleguide.jsx';
import AdminApp from './pages/admin/AdminApp.jsx';
import NotFound from './pages/NotFound.jsx';

import Checkout from './pages/Checkout.jsx';
import CheckoutPay from './pages/CheckoutPay.jsx';
import Order from './pages/Order.jsx';
import Info from './pages/Info.jsx';

export default function App() {
  return (
    <PageTransition>
      {(location) => (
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
      )}
    </PageTransition>
  );
}
