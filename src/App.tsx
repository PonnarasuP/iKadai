/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  ShoppingCart, 
  User as UserIcon, 
  Home, 
  History, 
  Plus, 
  Trash2, 
  ChevronRight, 
  ArrowLeft,
  Settings,
  X,
  CheckCircle2,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  PlusCircle,
  CreditCard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { cn } from './types';
import type { User, Product, CartItem, Order } from './types';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'home' | 'cart' | 'orders' | 'admin' | 'login' | 'profile'>('home');
  const [adminTab, setAdminTab] = useState<'products' | 'orders' | 'create_order'>('products');
  const [loginMode, setLoginMode] = useState<'selection' | 'customer' | 'admin'>('selection');
  const [adminError, setAdminError] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [upiId, setUpiId] = useState('yourname@upi');
  const [showOrderSuccess, setShowOrderSuccess] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<number | null>(null);

  // Admin state
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: '',
    description: '',
    price: 0,
    category: 'Groceries',
    image_url: ''
  });

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchSettings();
    const savedUser = localStorage.getItem('instamart_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    } else {
      setView('login');
    }
  }, []);

  useEffect(() => {
    if (view === 'admin' && user?.role !== 'admin') {
      setView('home');
    }
  }, [view, user]);

  const handleLogout = () => {
    localStorage.removeItem('instamart_user');
    setUser(null);
    setView('login');
    setShowLogoutConfirm(false);
    setCart([]);
  };

  const fetchProducts = async () => {
    const res = await fetch('/api/products');
    const data = await res.json();
    setProducts(data);
  };

  const fetchSettings = async () => {
    const res = await fetch('/api/settings');
    const data = await res.json();
    if (data.upi_id) setUpiId(data.upi_id);
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    if (loginMode === 'customer') {
      const mobile = formData.get('mobile') as string;
      const name = formData.get('name') as string;
      const address = formData.get('address') as string;

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, name, address })
      });
      const userData = await res.json();
      setUser(userData);
      localStorage.setItem('instamart_user', JSON.stringify(userData));
      setView('home');
    } else if (loginMode === 'admin') {
      const username = formData.get('username') as string;
      const password = formData.get('password') as string;

      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
        localStorage.setItem('instamart_user', JSON.stringify(userData));
        setView('home');
        setAdminError('');
      } else {
        setAdminError('Invalid admin credentials');
      }
    }
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === productId) {
        const newQty = Math.max(0, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const placeOrder = async () => {
    if (!user) return;
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: user.id,
        items: cart,
        total_amount: totalAmount
      })
    });
    const data = await res.json();
    setLastOrderId(data.orderId);
    setShowOrderSuccess(true);
    setCart([]);
  };

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      const isAvailable = user?.role === 'admin' || p.is_available === 1;
      return matchesSearch && matchesCategory && isAvailable;
    });
  }, [products, searchQuery, selectedCategory, user]);

  const categories = ['All', ...new Set(products.map(p => p.category))];

  if (view === 'login') {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-orange-500 mb-2">iKadai</h1>
            <p className="text-gray-500 italic">Freshness delivered in minutes</p>
          </div>

          {loginMode === 'selection' ? (
            <div className="space-y-4 pt-4">
              <h2 className="text-xl font-bold text-center text-gray-800 mb-6">Welcome! Please select login type</h2>
              <button 
                onClick={() => setLoginMode('customer')}
                className="w-full flex items-center gap-4 bg-white border-2 border-gray-100 p-6 rounded-2xl hover:border-orange-500 hover:bg-orange-50 transition-all group"
              >
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-orange-500 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                  <UserIcon size={24} />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-lg">Customer Login</h3>
                  <p className="text-sm text-gray-500">Shop for groceries and track orders</p>
                </div>
              </button>

              <button 
                onClick={() => setLoginMode('admin')}
                className="w-full flex items-center gap-4 bg-white border-2 border-gray-100 p-6 rounded-2xl hover:border-blue-500 hover:bg-blue-50 transition-all group"
              >
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                  <ShieldCheck size={24} />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-lg">Admin Login</h3>
                  <p className="text-sm text-gray-500">Manage products, orders and settings</p>
                </div>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => {
                    setLoginMode('selection');
                    setAdminError('');
                  }}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <ArrowLeft size={20} />
                </button>
                <h2 className="text-xl font-bold">
                  {loginMode === 'admin' ? 'Admin Authentication' : 'Customer Registration'}
                </h2>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                {loginMode === 'customer' ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
                      <input 
                        name="mobile" 
                        type="tel" 
                        required 
                        placeholder="Enter 10 digit mobile number"
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label>
                      <input 
                        name="name" 
                        type="text" 
                        required 
                        placeholder="Enter your name"
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Address</label>
                      <textarea 
                        name="address" 
                        required 
                        placeholder="Enter your full delivery address"
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all h-24"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Admin Username</label>
                      <input 
                        name="username" 
                        type="text" 
                        required 
                        placeholder="Enter admin username"
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                          name="password" 
                          type="password" 
                          required 
                          placeholder="Enter admin password"
                          className="w-full px-4 py-3 pl-12 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>
                    {adminError && (
                      <p className="text-red-500 text-sm font-medium">{adminError}</p>
                    )}
                    <p className="text-[10px] text-gray-400">Demo Credentials: admin / admin123</p>
                  </>
                )}
                
                <button 
                  type="submit"
                  className={`w-full text-white font-bold py-4 rounded-xl transition-colors shadow-lg ${
                    loginMode === 'admin' 
                      ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200' 
                      : 'bg-orange-500 hover:bg-orange-600 shadow-orange-200'
                  }`}
                >
                  {loginMode === 'admin' ? 'Login as Admin' : 'Get Started'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24 font-sans">
      {/* Header */}
      <header className="bg-white sticky top-0 z-40 px-4 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center text-white font-bold text-xl">i</div>
            <div>
              <h1 className="font-bold text-lg leading-tight">iKadai</h1>
              <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Fast Delivery</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {user?.role === 'admin' && (
              <button onClick={() => setView('admin')} className="p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
                <Settings size={24} />
              </button>
            )}
            <div className="text-right hidden sm:block">
              <p className="text-xs text-gray-500">Welcome,</p>
              <div className="flex items-center gap-2">
                <p className="font-bold text-sm">{user?.name}</p>
                {user?.role === 'admin' && (
                  <span className="bg-blue-100 text-blue-600 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Admin</span>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {view === 'home' && (
          <div className="max-w-7xl mx-auto mt-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text" 
                placeholder="Search for groceries, snacks and more..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-100 border-none rounded-2xl py-3 pl-12 pr-4 focus:ring-2 focus:ring-orange-500 transition-all outline-none"
              />
            </div>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto p-4">
        {view === 'home' && (
          <>
            {/* Categories */}
            <div className="flex gap-3 overflow-x-auto pb-4 no-scrollbar">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "px-6 py-2 rounded-full whitespace-nowrap font-medium transition-all text-sm",
                    selectedCategory === cat 
                      ? "bg-orange-500 text-white shadow-md shadow-orange-200" 
                      : "bg-white text-gray-600 border border-gray-200 hover:border-orange-300"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mt-2">
              {filteredProducts.map(product => (
                <motion.div 
                  layout
                  key={product.id}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col"
                >
                  <div className="aspect-square relative overflow-hidden group">
                    <img 
                      src={product.image_url || `https://picsum.photos/seed/${product.id}/400/400`} 
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-2 left-2 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-[10px] font-bold text-orange-600 shadow-sm uppercase">
                      {product.category}
                    </div>
                  </div>
                  <div className="p-3 flex flex-col flex-grow">
                    <h3 className="font-bold text-sm line-clamp-2 mb-1 h-10">{product.name}</h3>
                    <p className="text-xs text-gray-500 mb-3 line-clamp-1">{product.description}</p>
                    <div className="mt-auto flex items-center justify-between">
                      <span className="font-bold text-lg">₹{product.price}</span>
                      <button 
                        onClick={() => addToCart(product)}
                        className="bg-orange-50 text-orange-600 p-2 rounded-xl hover:bg-orange-600 hover:text-white transition-all border border-orange-100"
                      >
                        <Plus size={20} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            {filteredProducts.length === 0 && (
              <div className="text-center py-20">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search size={32} className="text-gray-300" />
                </div>
                <p className="text-gray-500 font-medium">No products found matching your search.</p>
              </div>
            )}
          </>
        )}

        {view === 'cart' && (
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-4 mb-6">
              <button onClick={() => setView('home')} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                <ArrowLeft size={24} />
              </button>
              <h2 className="text-2xl font-bold">My Cart</h2>
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl shadow-sm border border-gray-100">
                <div className="w-24 h-24 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <ShoppingCart size={40} className="text-orange-500" />
                </div>
                <h3 className="text-xl font-bold mb-2">Your cart is empty</h3>
                <p className="text-gray-500 mb-8">Add items to it now</p>
                <button 
                  onClick={() => setView('home')}
                  className="bg-orange-500 text-white px-8 py-3 rounded-xl font-bold hover:bg-orange-600 transition-colors"
                >
                  Shop Now
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                  {cart.map(item => (
                    <div key={item.id} className="p-4 flex gap-4 border-bottom border-gray-50 last:border-0">
                      <img src={item.image_url} alt={item.name} className="w-20 h-20 rounded-xl object-cover" referrerPolicy="no-referrer" />
                      <div className="flex-grow">
                        <h4 className="font-bold text-sm mb-1">{item.name}</h4>
                        <p className="text-xs text-gray-500 mb-2">₹{item.price} per unit</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 bg-gray-100 rounded-lg px-2 py-1">
                            <button onClick={() => updateQuantity(item.id, -1)} className="text-orange-600 font-bold p-1">-</button>
                            <span className="font-bold text-sm w-4 text-center">{item.quantity}</span>
                            <button onClick={() => updateQuantity(item.id, 1)} className="text-orange-600 font-bold p-1">+</button>
                          </div>
                          <span className="font-bold">₹{item.price * item.quantity}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 space-y-4">
                  <h3 className="font-bold text-lg">Bill Details</h3>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Item Total</span>
                    <span>₹{totalAmount}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Delivery Fee</span>
                    <span className="text-green-600 font-medium">FREE</span>
                  </div>
                  <div className="pt-4 border-t border-dashed border-gray-200 flex justify-between items-center">
                    <span className="font-bold text-lg">To Pay</span>
                    <span className="font-bold text-2xl text-orange-600">₹{totalAmount}</span>
                  </div>
                  <button 
                    onClick={placeOrder}
                    className="w-full bg-orange-500 text-white font-bold py-4 rounded-xl hover:bg-orange-600 transition-colors shadow-lg shadow-orange-200 flex items-center justify-center gap-2"
                  >
                    Proceed to Pay <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {view === 'profile' && (
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-4 mb-6">
              <button onClick={() => setView('home')} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                <ArrowLeft size={24} />
              </button>
              <h2 className="text-2xl font-bold">My Profile</h2>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 text-center border-b border-gray-50">
                <div className="w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4 text-orange-500">
                  <UserIcon size={48} />
                </div>
                <h3 className="text-2xl font-bold">{user?.name}</h3>
                <p className="text-gray-500">{user?.mobile}</p>
                <div className="mt-2 inline-block px-3 py-1 bg-orange-50 text-orange-600 rounded-full text-xs font-bold uppercase">
                  {user?.role}
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Delivery Address</label>
                  <div className="bg-gray-50 p-4 rounded-2xl text-gray-700 leading-relaxed">
                    {user?.address}
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-50">
                  <button 
                    onClick={() => setShowLogoutConfirm(true)}
                    className="w-full flex items-center justify-center gap-2 text-red-500 font-bold py-4 rounded-2xl hover:bg-red-50 transition-colors border border-red-100"
                  >
                    <X size={20} /> Logout from iKadai
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'orders' && (
          <div className="max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold mb-6">Order History</h2>
            <OrderHistory userId={user?.id} />
          </div>
        )}

        {view === 'admin' && user?.role === 'admin' && (
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button onClick={() => setView('home')} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-bold">Admin Panel</h2>
              </div>
              <div className="flex bg-gray-100 p-1 rounded-xl">
                <button 
                  onClick={() => setAdminTab('products')}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-bold transition-all",
                    adminTab === 'products' ? "bg-white text-orange-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  Products
                </button>
                <button 
                  onClick={() => setAdminTab('orders')}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-bold transition-all",
                    adminTab === 'orders' ? "bg-white text-orange-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  Orders
                </button>
                <button 
                  onClick={() => setAdminTab('create_order')}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-bold transition-all",
                    adminTab === 'create_order' ? "bg-white text-orange-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  New Order
                </button>
              </div>
            </div>

            {adminTab === 'products' ? (
              <div className="space-y-8">
                {/* UPI Settings */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <Settings size={20} className="text-orange-500" /> UPI Configuration
                  </h3>
                  <div className="flex gap-4">
                    <input 
                      type="text" 
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="Enter UPI ID (e.g., name@upi)"
                      className="flex-grow bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <button 
                      onClick={async () => {
                        await fetch('/api/settings', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ upi_id: upiId })
                        });
                        alert('UPI ID updated successfully!');
                      }}
                      className="bg-orange-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-orange-600 transition-colors"
                    >
                      Save
                    </button>
                  </div>
                </div>

                {/* Add Product */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                  <h3 className="font-bold text-lg mb-4">Add New Product</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      placeholder="Product Name"
                      value={newProduct.name}
                      onChange={e => setNewProduct({...newProduct, name: e.target.value})}
                      className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <input 
                      placeholder="Price (₹)"
                      type="number"
                      value={newProduct.price || ''}
                      onChange={e => setNewProduct({...newProduct, price: parseFloat(e.target.value)})}
                      className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <select 
                      value={newProduct.category}
                      onChange={e => setNewProduct({...newProduct, category: e.target.value})}
                      className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      <option>Groceries</option>
                      <option>Snacks</option>
                      <option>Beverages</option>
                      <option>Personal Care</option>
                      <option>Household</option>
                    </select>
                    <input 
                      placeholder="Image URL"
                      value={newProduct.image_url}
                      onChange={e => setNewProduct({...newProduct, image_url: e.target.value})}
                      className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <textarea 
                      placeholder="Description"
                      value={newProduct.description}
                      onChange={e => setNewProduct({...newProduct, description: e.target.value})}
                      className="md:col-span-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-orange-500 h-24"
                    />
                    <button 
                      onClick={async () => {
                        await fetch('/api/products', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(newProduct)
                        });
                        setNewProduct({ name: '', description: '', price: 0, category: 'Groceries', image_url: '' });
                        fetchProducts();
                      }}
                      className="md:col-span-2 bg-orange-500 text-white font-bold py-4 rounded-xl hover:bg-orange-600 transition-colors"
                    >
                      Add Product
                    </button>
                  </div>
                </div>

                {/* Manage Products */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                  <h3 className="font-bold text-lg mb-4">Manage Products</h3>
                  <div className="space-y-3">
                    {products.map(p => (
                      <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <img src={p.image_url} alt={p.name} className="w-12 h-12 rounded-lg object-cover" referrerPolicy="no-referrer" />
                          <div>
                            <p className="font-bold text-sm">{p.name}</p>
                            <p className="text-xs text-gray-500">₹{p.price} • {p.category}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={async () => {
                              await fetch(`/api/products/${p.id}/availability`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ is_available: p.is_available === 1 ? 0 : 1 })
                              });
                              fetchProducts();
                            }}
                            className={cn(
                              "p-2 rounded-full transition-colors",
                              p.is_available === 1 ? "text-green-500 hover:bg-green-50" : "text-gray-400 hover:bg-gray-100"
                            )}
                            title={p.is_available === 1 ? "Make Unavailable" : "Make Available"}
                          >
                            {p.is_available === 1 ? <Eye size={20} /> : <EyeOff size={20} />}
                          </button>
                          <button 
                            onClick={async () => {
                              await fetch(`/api/products/${p.id}`, { method: 'DELETE' });
                              fetchProducts();
                            }}
                            className="text-red-500 p-2 hover:bg-red-50 rounded-full transition-colors"
                          >
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : adminTab === 'orders' ? (
              <AdminOrders />
            ) : (
              <AdminCreateOrder products={products} onOrderCreated={() => {
                setAdminTab('orders');
              }} />
            )}
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-6 py-3 z-40">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <NavButton active={view === 'home'} icon={<Home size={24} />} label="Home" onClick={() => setView('home')} />
          <NavButton active={view === 'orders'} icon={<History size={24} />} label="Orders" onClick={() => setView('orders')} />
          <div className="relative">
            <NavButton active={view === 'cart'} icon={<ShoppingCart size={24} />} label="Cart" onClick={() => setView('cart')} />
            {cart.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-orange-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white">
                {cart.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </div>
          <NavButton active={view === 'profile'} icon={<UserIcon size={24} />} label="Profile" onClick={() => setView('profile')} />
        </div>
      </nav>

      {/* Order Success & Payment Modal */}
      <AnimatePresence>
        {showOrderSuccess && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-[40px] w-full max-w-md p-8 text-center relative overflow-hidden"
            >
              <button 
                onClick={() => setShowOrderSuccess(false)}
                className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={24} />
              </button>

              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 size={48} className="text-green-600" />
              </div>

              <h2 className="text-2xl font-bold mb-2">Order Placed!</h2>
              <p className="text-gray-500 mb-8">Scan QR to pay ₹{totalAmount} and confirm your order #{lastOrderId}</p>

              <div className="bg-gray-50 p-6 rounded-3xl inline-block mb-8 border border-gray-100">
                <QRCodeSVG 
                  value={`upi://pay?pa=${upiId}&pn=iKadai&am=${totalAmount}&cu=INR&tn=Order_${lastOrderId}`} 
                  size={200}
                  level="H"
                  includeMargin={true}
                />
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium text-gray-400">UPI ID: <span className="text-gray-900">{upiId}</span></p>
                <button 
                  onClick={() => {
                    setShowOrderSuccess(false);
                    setView('orders');
                  }}
                  className="w-full bg-orange-500 text-white font-bold py-4 rounded-2xl hover:bg-orange-600 transition-colors"
                >
                  View Order Status
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl w-full max-w-xs p-6 text-center relative"
            >
              <h3 className="text-xl font-bold mb-2">Logout?</h3>
              <p className="text-gray-500 mb-6">Are you sure you want to logout from iKadai?</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 px-4 py-3 rounded-xl font-bold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleLogout}
                  className="flex-1 px-4 py-3 rounded-xl font-bold bg-red-500 text-white hover:bg-red-600 transition-colors"
                >
                  Logout
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavButton({ active, icon, label, onClick }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-all",
        active ? "text-orange-500 scale-110" : "text-gray-400 hover:text-gray-600"
      )}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}

function OrderHistory({ userId }: { userId?: number }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      fetch(`/api/orders/${userId}`)
        .then(res => res.json())
        .then(data => {
          setOrders(data);
          setLoading(false);
        });
    }
  }, [userId]);

  if (loading) return <div className="text-center py-10">Loading orders...</div>;

  return (
    <div className="space-y-4">
      {orders.map(order => (
        <div key={order.id} className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-xs text-gray-400 font-bold uppercase mb-1">Order #{order.id}</p>
              <p className="text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString()}</p>
            </div>
            <span className={cn(
              "px-3 py-1 rounded-full text-[10px] font-bold uppercase",
              order.status === 'pending' ? "bg-orange-100 text-orange-600" : 
              order.status === 'delivered' ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
            )}>
              {order.status}
            </span>
          </div>
          <div className="space-y-2 mb-4">
            {order.items_summary.split(',').map((item, idx) => (
              <p key={idx} className="text-sm text-gray-700 flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-gray-300 rounded-full" /> {item}
              </p>
            ))}
          </div>
          <div className="pt-4 border-t border-gray-50 flex justify-between items-center">
            <div className="flex flex-col">
              <span className="text-[10px] text-gray-400 font-bold uppercase">Payment Method</span>
              <span className="text-sm font-medium text-gray-700">{order.payment_method}</span>
            </div>
            <div className="text-right">
              <span className="text-sm font-medium text-gray-500">Total Paid</span>
              <p className="font-bold text-lg">₹{order.total_amount}</p>
            </div>
          </div>
        </div>
      ))}
      {orders.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
          <p className="text-gray-400 font-medium">No orders yet</p>
        </div>
      )}
    </div>
  );
}

function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    const res = await fetch('/api/admin/orders');
    const data = await res.json();
    setOrders(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (orderId: number, status: string) => {
    await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    fetchOrders();
  };

  if (loading) return <div className="text-center py-10">Loading all orders...</div>;

  return (
    <div className="space-y-6">
      <h3 className="font-bold text-xl mb-4">Customer Orders</h3>
      {orders.map(order => (
        <div key={order.id} className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
          <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-400 uppercase">Order #{order.id}</span>
                <span className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                  order.status === 'pending' ? "bg-orange-100 text-orange-600" : 
                  order.status === 'delivered' ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                )}>
                  {order.status}
                </span>
              </div>
              <h4 className="font-bold text-lg">{order.user_name}</h4>
              <p className="text-sm text-gray-500 flex items-center gap-2">
                <History size={14} /> {new Date(order.created_at).toLocaleString()}
              </p>
              <p className="text-sm text-gray-600 font-medium">{order.user_mobile}</p>
              <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                <CreditCard size={12} /> Paid via {order.payment_method}
              </p>
              <div className="bg-gray-50 p-3 rounded-xl text-xs text-gray-600 leading-relaxed mt-2">
                <p className="font-bold text-[10px] uppercase text-gray-400 mb-1">Delivery Address</p>
                {order.user_address}
              </div>
            </div>
            
            <div className="flex flex-col gap-2 min-w-[150px]">
              <p className="text-right font-bold text-2xl text-orange-600 mb-2">₹{order.total_amount}</p>
              <button 
                onClick={() => updateStatus(order.id, 'delivered')}
                disabled={order.status === 'delivered'}
                className="w-full bg-green-600 text-white text-xs font-bold py-2.5 rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Mark Delivered
              </button>
              <button 
                onClick={() => updateStatus(order.id, 'cancelled')}
                disabled={order.status === 'cancelled'}
                className="w-full bg-red-50 text-red-600 text-xs font-bold py-2.5 rounded-xl hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel Order
              </button>
              {order.status !== 'pending' && (
                <button 
                  onClick={() => updateStatus(order.id, 'pending')}
                  className="w-full bg-gray-100 text-gray-600 text-xs font-bold py-2.5 rounded-xl hover:bg-gray-200 transition-colors"
                >
                  Reset to Pending
                </button>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-50">
            <p className="text-[10px] font-bold uppercase text-gray-400 mb-3">Order Items</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {order.items_summary.split(',').map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 text-sm text-gray-700 bg-gray-50 px-3 py-2 rounded-lg">
                  <div className="w-1.5 h-1.5 bg-orange-400 rounded-full" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
      {orders.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
          <p className="text-gray-400 font-medium">No customer orders found</p>
        </div>
      )}
    </div>
  );
}

function AdminCreateOrder({ products, onOrderCreated }: { products: Product[], onOrderCreated: () => void }) {
  const [customer, setCustomer] = useState({ name: '', mobile: '', address: '' });
  const [orderItems, setOrderItems] = useState<{ id: number, name: string, price: number, quantity: number }[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const total = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const addProduct = (p: Product) => {
    setOrderItems(prev => {
      const existing = prev.find(item => item.id === p.id);
      if (existing) {
        return prev.map(item => item.id === p.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { id: p.id, name: p.name, price: p.price, quantity: 1 }];
    });
  };

  const updateQty = (id: number, delta: number) => {
    setOrderItems(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, quantity: Math.max(0, item.quantity + delta) };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orderItems.length === 0) return alert('Please add items to order');
    if (!customer.mobile || !customer.name) return alert('Please provide customer name and mobile');
    
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer,
          items: orderItems,
          total_amount: total,
          payment_method: paymentMethod
        })
      });
      if (res.ok) {
        alert('Order created successfully!');
        onOrderCreated();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="space-y-6">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
          <h3 className="font-bold text-lg mb-4">Customer Details</h3>
          <div className="space-y-4">
            <input 
              placeholder="Customer Name"
              value={customer.name}
              onChange={e => setCustomer({...customer, name: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-orange-500"
            />
            <input 
              placeholder="Mobile Number"
              value={customer.mobile}
              onChange={e => setCustomer({...customer, mobile: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-orange-500"
            />
            <textarea 
              placeholder="Delivery Address"
              value={customer.address}
              onChange={e => setCustomer({...customer, address: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-orange-500 h-24"
            />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
          <h3 className="font-bold text-lg mb-4">Select Products</h3>
          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
            {products.map(p => (
              <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-colors">
                <div className="flex items-center gap-3">
                  <img src={p.image_url} alt={p.name} className="w-10 h-10 rounded-lg object-cover" referrerPolicy="no-referrer" />
                  <div>
                    <p className="font-bold text-sm">{p.name}</p>
                    <p className="text-xs text-gray-500">₹{p.price}</p>
                  </div>
                </div>
                <button 
                  onClick={() => addProduct(p)}
                  className="bg-orange-100 text-orange-600 p-2 rounded-lg hover:bg-orange-500 hover:text-white transition-all"
                >
                  <Plus size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 sticky top-24">
          <h3 className="font-bold text-lg mb-4">Order Summary</h3>
          <div className="space-y-4 mb-6">
            {orderItems.map(item => (
              <div key={item.id} className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm">{item.name}</p>
                  <p className="text-xs text-gray-500">₹{item.price} x {item.quantity}</p>
                </div>
                <div className="flex items-center gap-3 bg-gray-100 rounded-lg px-2 py-1">
                  <button onClick={() => updateQty(item.id, -1)} className="text-orange-600 font-bold p-1">-</button>
                  <span className="font-bold text-sm w-4 text-center">{item.quantity}</span>
                  <button onClick={() => updateQty(item.id, 1)} className="text-orange-600 font-bold p-1">+</button>
                </div>
              </div>
            ))}
            {orderItems.length === 0 && <p className="text-gray-400 text-sm text-center py-4 italic">No items added yet</p>}
          </div>

          <div className="space-y-4 pt-4 border-t border-gray-100">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Payment Method</label>
              <div className="flex gap-2">
                {['Cash', 'UPI', 'Card'].map(m => (
                  <button 
                    key={m}
                    onClick={() => setPaymentMethod(m)}
                    className={cn(
                      "flex-1 py-2 rounded-xl text-xs font-bold transition-all",
                      paymentMethod === m ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center">
              <span className="font-bold text-gray-500">Total Amount</span>
              <span className="font-bold text-2xl text-orange-600">₹{total}</span>
            </div>

            <button 
              onClick={handleSubmit}
              disabled={isSubmitting || orderItems.length === 0}
              className="w-full bg-orange-500 text-white font-bold py-4 rounded-2xl hover:bg-orange-600 transition-colors shadow-lg shadow-orange-200 disabled:opacity-50"
            >
              {isSubmitting ? 'Creating Order...' : 'Confirm & Place Order'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
