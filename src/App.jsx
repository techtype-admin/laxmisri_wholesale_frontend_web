import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { CartProvider } from './store/context/CartContext';

import StoreLayout from './store/layout/Layout';
import Store from './store/pages/Store';
import ProductDetail from './store/pages/ProductDetail';
import Tickets from './store/pages/Tickets';

import Layout from './layout/Layout';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Users from './pages/Users';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

function renderAppRoutes() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              {/* <Route path="/" element={<Navigate to="/store" replace />} /> */}

              {/* Public customer storefront with StoreLayout */}
              <Route element={<StoreLayout />}>
                <Route path="/" element={<Store />} />
                <Route path="/product/:sku" element={<ProductDetail />} />
                <Route path="/tickets" element={<Tickets />} />
              </Route>

              <Route path="/login" element={<Login />} />

              {/* Admin / catalog management with Admin Layout */}
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/products" element={<Products />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/users" element={<Users />} />
              </Route>

              <Route path="*" element={<Navigate to="/store" replace />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default function App() {
  const appTree = renderAppRoutes();

  if (!googleClientId) {
    return appTree;
  }

  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      {appTree}
    </GoogleOAuthProvider>
  );
}