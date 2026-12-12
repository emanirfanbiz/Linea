import { Routes, Route } from 'react-router-dom';
import PageTransition from './components/motion/PageTransition.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Styleguide from './pages/Styleguide.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <PageTransition>
      {(location) => (
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="/styleguide" element={<Styleguide />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      )}
    </PageTransition>
  );
}
