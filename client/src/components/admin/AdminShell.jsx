import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api, useAdminLoad } from '../../lib/adminApi.js';

const link = ({ isActive }) =>
  `px-1 py-1 text-[13px] font-medium ${isActive ? 'border-b-2 border-white' : 'border-b-2 border-transparent text-white/70 hover:text-white'}`;

export default function AdminShell() {
  const navigate = useNavigate();
  const { data, error } = useAdminLoad('/me'); // a 401 here sends you to the login page

  async function logout() {
    try {
      await api('/logout', { method: 'POST' });
    } catch {
      /* the cookie is cleared by the server when it works */
    }
    navigate('/admin/login', { replace: true });
  }

  if (error) return <p className="p-8">{error}</p>;
  if (!data) return <p className="p-8 text-neutral-600">Loading...</p>;

  return (
    <>
      <header className="bg-black text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <span className="text-[1.25rem] font-extrabold tracking-tight">LINEA</span>
          <span className="text-[11px] uppercase tracking-[0.14em] text-white/60">Admin</span>
          <nav aria-label="Admin" className="flex flex-wrap gap-x-4 gap-y-1">
            <NavLink to="/admin" end className={link}>Dashboard</NavLink>
            <NavLink to="/admin/products" className={link}>Products</NavLink>
            <NavLink to="/admin/orders" className={link}>Orders</NavLink>
            <NavLink to="/admin/messages" className={link}>Messages</NavLink>
            <NavLink to="/admin/subscribers" className={link}>Subscribers</NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-4 text-[13px]">
            <span className="hidden text-white/60 sm:inline">{data.email}</span>
            <button type="button" onClick={logout} className="underline underline-offset-4">
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">
        <Outlet />
      </main>
    </>
  );
}