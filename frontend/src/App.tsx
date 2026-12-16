import { Routes, Route } from 'react-router-dom'
import Layout from '@/components/layout/Layout'
import AdminShell from '@/components/admin/AdminShell'
import Home from '@/pages/Home'
import Menu from '@/pages/Menu'
import Product from '@/pages/Product'
import Cart from '@/pages/Cart'
import Checkout from '@/pages/Checkout'
import Track from '@/pages/Track'
import Placeholder from '@/pages/Placeholder'
import AdminLogin from '@/pages/admin/Login'
import AdminDashboard from '@/pages/admin/Dashboard'
import AdminOrders from '@/pages/admin/Orders'
import AdminPayments from '@/pages/admin/Payments'
import AdminProducts from '@/pages/admin/Products'
import AdminSettings from '@/pages/admin/Settings'

export default function App() {
  return (
    <Layout>
      <Routes>
        {/* Customer routes */}
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/product/:id" element={<Product />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/track" element={<Track />} />
        <Route path="/track/:orderId" element={<Track />} />

        {/* Admin routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminShell />}>
          <Route index element={<AdminDashboard />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrders />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route path="*" element={<Placeholder title="Page not found" />} />
      </Routes>
    </Layout>
  )
}
