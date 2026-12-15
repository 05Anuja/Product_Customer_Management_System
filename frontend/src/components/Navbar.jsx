import { Link, useLocation } from 'react-router-dom';
import { Menu, Plus } from 'lucide-react';

const getPageMeta = (pathname) => {
  if (pathname === '/') return { title: 'Dashboard', subtitle: 'Overview of inventory, customers, and orders' };
  if (pathname === '/products') return { title: 'Products', subtitle: 'Manage your product catalog and stock levels' };
  if (pathname === '/products/new') return { title: 'Add Product', subtitle: 'Create a new product entry' };
  if (pathname.startsWith('/products/') && pathname.endsWith('/edit')) {
    return { title: 'Edit Product', subtitle: 'Update product pricing, stock, or status' };
  }
  if (pathname === '/customers') return { title: 'Customers', subtitle: 'Manage customer directory and contact details' };
  if (pathname === '/customers/new') return { title: 'Add Customer', subtitle: 'Register a new customer account' };
  if (pathname.startsWith('/customers/') && pathname.endsWith('/edit')) {
    return { title: 'Edit Customer', subtitle: 'Update customer information or status' };
  }
  if (pathname === '/orders') return { title: 'Orders', subtitle: 'Track customer orders and revenue' };
  if (pathname === '/orders/new') return { title: 'Create Order', subtitle: 'Select an active customer and add products' };
  if (pathname.startsWith('/orders/')) return { title: 'Order Details', subtitle: 'Complete order summary and line items' };
  return { title: 'OrderFlow', subtitle: '' };
};

const Navbar = ({ onMenuClick }) => {
  const { pathname } = useLocation();
  const { title, subtitle } = getPageMeta(pathname);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-lg font-semibold text-slate-900 leading-tight">{title}</h1>
          {subtitle && <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {pathname !== '/orders/new' && (
          <Link
            to="/orders/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-2xs transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>New Order</span>
          </Link>
        )}
      </div>
    </header>
  );
};

export default Navbar;
