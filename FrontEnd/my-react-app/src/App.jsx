import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, Package, User, LogOut, Search, Filter, Tag, Phone } from 'lucide-react';


const API_URL = 'http://localhost:5000/api';

const App = () => {
  const [view, setView] = useState('login');
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Admin states
  const [itemForm, setItemForm] = useState({
    name: '', description: '', price: '', discount: 0, category: '', image: '', stock: ''
  });
  const [editingItem, setEditingItem] = useState(null);
  const [orderFilter, setOrderFilter] = useState({ username: '', orderId: '' });

  // Auth states
  const [authForm, setAuthForm] = useState({ username: '', password: '', phone: '' });

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setUser(JSON.parse(userData));
      setView('shop');
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchItems();
      fetchCategories();
      if (user.isAdmin) fetchOrders();
    }
  }, [user]);

  const fetchItems = async () => {
    try {
      const res = await fetch(`${API_URL}/items`);
      const data = await res.json();
      setItems(data);
    } catch (error) {
      console.error('Error fetching items:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_URL}/categories`);
      const data = await res.json();
      setCategories(data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setOrders(data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const handleAuth = async (isLogin) => {
    try {
      const endpoint = isLogin ? '/login' : '/register';
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await res.json();
      
      if (res.ok) {
        if (isLogin) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(data));
          setUser(data);
          setView('shop');
        } else {
          alert('Registration successful! Please login.');
          setView('login');
        }
      } else {
        alert(data.message);
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setCart([]);
    setView('login');
  };

  const addToCart = (item) => {
    const existing = cart.find(c => c._id === item._id);
    if (existing) {
      setCart(cart.map(c => c._id === item._id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
  };

  const updateCartQuantity = (itemId, delta) => {
    setCart(cart.map(c => {
      if (c._id === itemId) {
        const newQty = c.quantity + delta;
        return newQty > 0 ? { ...c, quantity: newQty } : c;
      }
      return c;
    }).filter(c => c.quantity > 0));
  };

  const removeFromCart = (itemId) => {
    setCart(cart.filter(c => c._id !== itemId));
  };

  const calculateTotal = () => {
    return cart.reduce((sum, item) => {
      const price = item.price * (1 - item.discount / 100);
      return sum + (price * item.quantity);
    }, 0);
  };

  const placeOrder = async () => {
    try {
      const token = localStorage.getItem('token');
      const orderItems = cart.map(item => ({
        itemId: item._id,
        name: item.name,
        price: item.price,
        discount: item.discount,
        quantity: item.quantity,
        finalPrice: item.price * (1 - item.discount / 100) * item.quantity
      }));

      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          items: orderItems,
          totalAmount: calculateTotal()
        })
      });

      const data = await res.json();
      if (res.ok) {
        alert(`Order placed successfully! Order ID: ${data.orderId}\nAdmin has been notified via WhatsApp.`);
        setCart([]);
        setView('shop');
      }
    } catch (error) {
      alert('Error placing order: ' + error.message);
    }
  };

  const handleItemSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const method = editingItem ? 'PUT' : 'POST';
      const url = editingItem ? `${API_URL}/items/${editingItem._id}` : `${API_URL}/items`;
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(itemForm)
      });

      if (res.ok) {
        fetchItems();
        setItemForm({ name: '', description: '', price: '', discount: 0, category: '', image: '', stock: '' });
        setEditingItem(null);
        alert(editingItem ? 'Item updated!' : 'Item added!');
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const deleteItem = async (id) => {
    if (!confirm('Delete this item?')) return;
    try {
      const token = localStorage.getItem('token');
      await fetch(`${API_URL}/items/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchItems();
    } catch (error) {
      alert('Error deleting item: ' + error.message);
    }
  };

  const filteredItems = items.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Login/Register View
  if (view === 'login' || view === 'register') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-red-500 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md transform hover:scale-105 transition-transform duration-300">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
              📚 Vishwa BookShop
            </h1>
            <p className="text-gray-600">Your one-stop shop for everything</p>
          </div>
          
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Username"
              className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors"
              value={authForm.username}
              onChange={e => setAuthForm({ ...authForm, username: e.target.value })}
            />
            <input
              type="password"
              placeholder="Password"
              className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors"
              value={authForm.password}
              onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
            />
            {view === 'register' && (
              <input
                type="tel"
                placeholder="Phone Number"
                className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors"
                value={authForm.phone}
                onChange={e => setAuthForm({ ...authForm, phone: e.target.value })}
              />
            )}
            
            <button
              onClick={() => handleAuth(view === 'login')}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white p-4 rounded-xl font-semibold hover:shadow-lg transform hover:-translate-y-1 transition-all duration-200"
            >
              {view === 'login' ? 'Login' : 'Register'}
            </button>
            
            <button
              onClick={() => setView(view === 'login' ? 'register' : 'login')}
              className="w-full text-purple-600 hover:text-pink-600 font-medium transition-colors"
            >
              {view === 'login' ? "Don't have an account? Register" : 'Already have an account? Login'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Shop View
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 via-pink-500 to-red-500 text-white shadow-lg sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold flex items-center gap-2">
              📚 Vishwa BookShop
            </h1>
            
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full">
                <User size={20} />
                {user?.username}
              </span>
              
              {!user?.isAdmin && (
                <button
                  onClick={() => setView('cart')}
                  className="relative bg-white/20 p-3 rounded-full hover:bg-white/30 transition-colors"
                >
                  <ShoppingCart size={24} />
                  {cart.length > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">
                      {cart.length}
                    </span>
                  )}
                </button>
              )}
              
              {user?.isAdmin && (
                <>
                  <button
                    onClick={() => setView('admin')}
                    className="bg-white/20 px-4 py-2 rounded-full hover:bg-white/30 transition-colors flex items-center gap-2"
                  >
                    <Plus size={20} /> Manage Items
                  </button>
                  <button
                    onClick={() => setView('orders')}
                    className="bg-white/20 px-4 py-2 rounded-full hover:bg-white/30 transition-colors flex items-center gap-2"
                  >
                    <Package size={20} /> Orders
                  </button>
                </>
              )}
              
              {view !== 'shop' && !user?.isAdmin && (
                <button
                  onClick={() => setView('shop')}
                  className="bg-white/20 px-4 py-2 rounded-full hover:bg-white/30 transition-colors"
                >
                  Shop
                </button>
              )}
              
              <button
                onClick={handleLogout}
                className="bg-red-500 p-3 rounded-full hover:bg-red-600 transition-colors"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Shop View */}
      {view === 'shop' && (
        <div className="container mx-auto px-4 py-8">
          {/* Search and Filter */}
          <div className="mb-8 space-y-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search items..."
                className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-2xl focus:border-purple-500 focus:outline-none"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex gap-2 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-6 py-2 rounded-full font-medium whitespace-nowrap transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                All Items
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-6 py-2 rounded-full font-medium whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                      : 'bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Items Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredItems.map(item => (
              <div key={item._id} className="bg-white rounded-2xl shadow-lg overflow-hidden transform hover:scale-105 transition-all duration-300 hover:shadow-2xl">
                <div className="relative">
                  <div className="h-48 bg-gradient-to-br from-purple-200 to-pink-200 flex items-center justify-center">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-6xl">📦</span>
                    )}
                  </div>
                  {item.discount > 0 && (
                    <div className="absolute top-3 right-3 bg-red-500 text-white px-4 py-2 rounded-full font-bold shadow-lg transform rotate-12 animate-pulse">
                      -{item.discount}%
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 bg-purple-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                    {item.category}
                  </div>
                </div>
                
                <div className="p-4">
                  <h3 className="font-bold text-xl mb-2 text-gray-800">{item.name}</h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{item.description}</p>
                  
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      {item.discount > 0 ? (
                        <div>
                          <span className="text-gray-400 line-through text-sm">Rs.{item.price}</span>
                          <span className="text-2xl font-bold text-purple-600 ml-2">
                            Rs.{(item.price * (1 - item.discount / 100)).toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-2xl font-bold text-purple-600">Rs.{item.price}</span>
                      )}
                    </div>
                    <span className="text-sm text-gray-500">Stock: {item.stock}</span>
                  </div>
                  
                  {!user?.isAdmin && (
                    <button
                      onClick={() => addToCart(item)}
                      disabled={item.stock === 0}
                      className={`w-full py-3 rounded-xl font-semibold transition-all ${
                        item.stock === 0
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg transform hover:-translate-y-1'
                      }`}
                    >
                      {item.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cart View */}
      {view === 'cart' && (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <h2 className="text-3xl font-bold mb-8 text-gray-800">Shopping Cart</h2>
          
          {cart.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl shadow-lg">
              <ShoppingCart size={64} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500 text-xl">Your cart is empty</p>
              <button
                onClick={() => setView('shop')}
                className="mt-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-3 rounded-xl font-semibold hover:shadow-lg"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map(item => {
                const finalPrice = item.price * (1 - item.discount / 100);
                return (
                  <div key={item._id} className="bg-white rounded-2xl shadow-lg p-6 flex items-center gap-6">
                    <div className="w-24 h-24 bg-gradient-to-br from-purple-200 to-pink-200 rounded-xl flex items-center justify-center text-3xl flex-shrink-0">
                      {item.image ? <img src={item.image} alt={item.name} className="w-full h-full object-cover rounded-xl" /> : '📦'}
                    </div>
                    
                    <div className="flex-1">
                      <h3 className="font-bold text-xl mb-1">{item.name}</h3>
                      <p className="text-gray-600 text-sm">{item.category}</p>
                      <div className="mt-2">
                        {item.discount > 0 && (
                          <span className="text-red-500 font-semibold mr-2">-{item.discount}%</span>
                        )}
                        <span className="text-lg font-bold text-purple-600">Rs.{finalPrice.toFixed(2)}</span>
                        {item.discount > 0 && (
                          <span className="text-gray-400 line-through ml-2">Rs.{item.price}</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 bg-gray-100 rounded-xl p-2">
                        <button
                          onClick={() => updateCartQuantity(item._id, -1)}
                          className="w-8 h-8 bg-white rounded-lg flex items-center justify-center hover:bg-gray-200"
                        >
                          <Minus size={16} />
                        </button>
                        <span className="w-12 text-center font-bold">{item.quantity}</span>
                        <button
                          onClick={() => updateCartQuantity(item._id, 1)}
                          className="w-8 h-8 bg-white rounded-lg flex items-center justify-center hover:bg-gray-200"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                      
                      <div className="text-right min-w-24">
                        <p className="text-sm text-gray-500">Subtotal</p>
                        <p className="text-xl font-bold text-purple-600">
                          Rs.{(finalPrice * item.quantity).toFixed(2)}
                        </p>
                      </div>
                      
                      <button
                        onClick={() => removeFromCart(item._id)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                );
              })}
              
              <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl shadow-lg p-6">
                <div className="flex justify-between items-center mb-6">
                  <span className="text-2xl font-bold">Total Amount:</span>
                  <span className="text-3xl font-bold">Rs.{calculateTotal().toFixed(2)}</span>
                </div>
                
                <button
                  onClick={placeOrder}
                  className="w-full bg-white text-purple-600 py-4 rounded-xl font-bold text-lg hover:shadow-2xl transform hover:-translate-y-1 transition-all"
                >
                  Place Order
                </button>
                
                <p className="text-center text-white/80 text-sm mt-4">
                  📱 Order will be sent to admin via WhatsApp with Order ID
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Admin Item Management */}
      {view === 'admin' && user?.isAdmin && (
        <div className="container mx-auto px-4 py-8">
          <h2 className="text-3xl font-bold mb-8 text-gray-800">Manage Items</h2>
          
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Form */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-6">{editingItem ? 'Edit Item' : 'Add New Item'}</h3>
              <form onSubmit={handleItemSubmit} className="space-y-4">
                <input
                  type="text"
                  placeholder="Item Name"
                  required
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                  value={itemForm.name}
                  onChange={e => setItemForm({ ...itemForm, name: e.target.value })}
                />
                <textarea
                  placeholder="Description"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                  rows="3"
                  value={itemForm.description}
                  onChange={e => setItemForm({ ...itemForm, description: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Price"
                  required
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                  value={itemForm.price}
                  onChange={e => setItemForm({ ...itemForm, price: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Discount %"
                  min="0"
                  max="100"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                  value={itemForm.discount}
                  onChange={e => setItemForm({ ...itemForm, discount: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="Category (e.g., Books, Pencils)"
                  required
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                  value={itemForm.category}
                  onChange={e => setItemForm({ ...itemForm, category: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="Image URL"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                  value={itemForm.image}
                  onChange={e => setItemForm({ ...itemForm, image: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Stock"
                  required
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                  value={itemForm.stock}
                  onChange={e => setItemForm({ ...itemForm, stock: e.target.value })}
                />
                
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg"
                  >
                    {editingItem ? 'Update Item' : 'Add Item'}
                  </button>
                  {editingItem && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(null);
                        setItemForm({ name: '', description: '', price: '', discount: 0, category: '', image: '', stock: '' });
                      }}
                      className="px-6 bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
            
            {/* Items List */}
            <div className="space-y-4">
              <h3 className="text-xl font-bold">Current Items</h3>
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {items.map(item => (
                  <div key={item._id} className="bg-white rounded-xl shadow p-4 flex items-center gap-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-200 to-pink-200 rounded-lg flex items-center justify-center flex-shrink-0">
                      {item.image ? <img src={item.image} alt={item.name} className="w-full h-full object-cover rounded-lg" /> : '📦'}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold">{item.name}</h4>
                      <p className="text-sm text-gray-600">{item.category} • Rs.{item.price}</p>
                      {item.discount > 0 && (
                        <span className="text-red-500 text-sm font-semibold">-{item.discount}% OFF</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setEditingItem(item);
                          setItemForm(item);
                        }}
                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteItem(item._id)}
                        className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Orders View */}
      {view === 'orders' && user?.isAdmin && (
        <div className="container mx-auto px-4 py-8">
          <h2 className="text-3xl font-bold mb-8 text-gray-800">Order Management</h2>
          
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <h3 className="font-bold mb-4">Filter Orders</h3>
            <div className="flex gap-4">
              <input
                type="text"
                placeholder="Search by Username"
                className="flex-1 p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                value={orderFilter.username}
                onChange={e => setOrderFilter({ ...orderFilter, username: e.target.value })}
              />
              <input
                type="text"
                placeholder="Search by Order ID"
                className="flex-1 p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                value={orderFilter.orderId}
                onChange={e => setOrderFilter({ ...orderFilter, orderId: e.target.value })}
              />
              <button
                onClick={fetchOrders}
                className="px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold hover:shadow-lg"
              >
                Search
              </button>
            </div>
          </div>
          
          <div className="space-y-4">
            {orders.filter(order => {
              const matchUsername = !orderFilter.username || order.username.toLowerCase().includes(orderFilter.username.toLowerCase());
              const matchOrderId = !orderFilter.orderId || order.orderId.toLowerCase().includes(orderFilter.orderId.toLowerCase());
              return matchUsername && matchOrderId;
            }).map(order => (
              <div key={order._id} className="bg-white rounded-2xl shadow-lg p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-2xl font-bold text-purple-600">{order.orderId}</h3>
                    <div className="flex items-center gap-4 mt-2 text-gray-600">
                      <span className="flex items-center gap-1">
                        <User size={16} /> {order.username}
                      </span>
                      <span className="flex items-center gap-1">
                        <Phone size={16} /> {order.userPhone}
                      </span>
                      <span className="text-sm">
                        {new Date(order.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500 mb-1">Total Amount</p>
                    <p className="text-3xl font-bold text-purple-600">Rs.{order.totalAmount.toFixed(2)}</p>
                  </div>
                </div>
                
                <div className="border-t pt-4 mb-4">
                  <h4 className="font-semibold mb-3">Order Items:</h4>
                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                        <div className="flex-1">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-sm text-gray-600">
                            Quantity: {item.quantity} × Rs.{item.price}
                            {item.discount > 0 && <span className="text-red-500 ml-2">(-{item.discount}%)</span>}
                          </p>
                        </div>
                        <p className="font-bold text-purple-600">Rs.{item.finalPrice.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <span className={`px-4 py-2 rounded-full font-semibold ${
                    order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                    order.status === 'processing' ? 'bg-blue-100 text-blue-700' :
                    order.status === 'completed' ? 'bg-green-100 text-green-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {order.status.toUpperCase()}
                  </span>
                  
                  <select
                    className="flex-1 p-2 border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:outline-none"
                    value={order.status}
                    onChange={async (e) => {
                      try {
                        const token = localStorage.getItem('token');
                        await fetch(`${API_URL}/orders/${order._id}/status`, {
                          method: 'PUT',
                          headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`
                          },
                          body: JSON.stringify({ status: e.target.value })
                        });
                        fetchOrders();
                      } catch (error) {
                        alert('Error updating status');
                      }
                    }}
                  >
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
            ))}
            
            {orders.length === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl">
                <Package size={64} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 text-xl">No orders yet</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;