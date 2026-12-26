import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { CartProvider } from './store/context/CartContext';
import StoreHome from './store/layout/StoreHome';
import ProductDetail from './store/pages/ProductDetail';
import Layout from './layout/Layout';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Users from './pages/Users';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              {/* Public customer storefront & auth */}
              <Route path="/" element={<Navigate to="/store" replace />} />
              <Route path="/store" element={<StoreHome />} />
              <Route path="/product/:sku" element={<ProductDetail />} />
              <Route path="/login" element={<Login />} />

              {/* Admin / catalog management with Layout */}
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/products" element={<Products />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/users" element={<Users />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/store" replace />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}