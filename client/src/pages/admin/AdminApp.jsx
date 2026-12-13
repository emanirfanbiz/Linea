import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AdminShell from '../../components/admin/AdminShell.jsx';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';
import Products from './Products.jsx';
import ProductForm from './ProductForm.jsx';
import Orders from './Orders.jsx';
import OrderDetail from './OrderDetail.jsx';

// All of /admin/*. Plain pages: no smooth scroll (data-lenis-prevent makes the
// wheel scroll natively here), no page curtain (skipped for /admin in
// PageTransition) and no motion effects. Search engines are told to stay out.
export default function AdminApp() {
  useEffect(() => {
    const previous = document.title;
    document.title = 'Admin | LINEA';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.title = previous;
      meta.remove();
    };
  }, []);

  return (
    <div data-lenis-prevent className="min-h-screen bg-ash text-black">
      <Routes>
        <Route path="login" element={<Login />} />
        <Route element={<AdminShell />}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id" element={<ProductForm />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:id" element={<OrderDetail />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </div>
  );
}
