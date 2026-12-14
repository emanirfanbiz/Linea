
import { useEffect, lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

const AdminShell = lazy(() => import('../../components/admin/AdminShell.jsx'));
const Login = lazy(() => import('./Login.jsx'));
const Dashboard = lazy(() => import('./Dashboard.jsx'));
const Products = lazy(() => import('./Products.jsx'));
const ProductForm = lazy(() => import('./ProductForm.jsx'));
const Orders = lazy(() => import('./Orders.jsx'));
const OrderDetail = lazy(() => import('./OrderDetail.jsx'));
const Messages = lazy(() => import('./Messages.jsx'));
const Subscribers = lazy(() => import('./Subscribers.jsx'));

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
      <Suspense fallback={null}>
        <Routes>
          <Route path="login" element={<Login />} />

          <Route element={<AdminShell />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id" element={<ProductForm />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="messages" element={<Messages />} />
            <Route path="subscribers" element={<Subscribers />} />
          </Route>

          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}
