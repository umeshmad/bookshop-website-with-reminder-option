import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, Package, User, LogOut, ChevronLeft, ChevronRight, Edit, X } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const App = () => {
  const [view, setView] = useState(() => {
  // Check if URL contains admin-panel to go directly to admin login
  const path = window.location.pathname;
  if (path.includes('admin-panel')) {
    return 'admin-login';
  }
  return 'home';
  });
  const [adminUser, setAdminUser] = useState(null);
  const [defaultNavNames, setDefaultNavNames] = useState({
  books: 'Books',
  stationery: 'Stationery',
  writingBooks: 'Writing Books'
  });
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [slides, setSlides] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [navItems, setNavItems] = useState([]);
  const [customNavItems, setCustomNavItems] = useState([]);
  
  // Default navigation items (always visible)
  const defaultNavItems = [
    { _id: 'default-books', name: 'Books', type: 'books', isDefault: true },
    { _id: 'default-stationery', name: 'Stationery', type: 'simple', isDefault: true },
    { _id: 'default-writing-books', name: 'Writing Books', type: 'writing-books', isDefault: true }
  ];
  const [selectedGrade, setSelectedGrade] = useState(null);
  const [selectedPublisher, setSelectedPublisher] = useState(null);
  const [publishers, setPublishers] = useState([]);
  const [settings, setSettings] = useState({ slideDuration: 5000, courierCharge: 0 });
  
  const [itemForm, setItemForm] = useState({
    name: '', description: '', price: '', discount: 0, category: '', subcategory: '', 
    publisher: '', grade: '', image: '', imageFile: null, stock: ''
  });
  const [editingItem, setEditingItem] = useState(null);

  const [slideForm, setSlideForm] = useState({ image: '', imageFile: null });
  const [navForm, setNavForm] = useState({ name: '', type: 'simple' });
  const [publisherForm, setPublisherForm] = useState({ name: '', grades: [] });
  const [editingPublisher, setEditingPublisher] = useState(null);

  const [authForm, setAuthForm] = useState({ username: '', password: '' });
  const [checkoutForm, setCheckoutForm] = useState({ phone1: '', phone2: '', address: '' });

  const grades = ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Grade 13'];

  useEffect(() => {
  fetchSlides();
  fetchNavItems();
  fetchItems();
  fetchPublishers();
  fetchSettings();
  fetchDefaultNavNames();
  const token = localStorage.getItem('adminToken');
  const userData = localStorage.getItem('adminUser');
  if (token && userData) {
    setAdminUser(JSON.parse(userData));
  }
}, []);

  useEffect(() => {
    if (slides.length > 0) {
      const timer = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % slides.length);
      }, settings.slideDuration);
      return () => clearInterval(timer);
    }
  }, [slides, settings.slideDuration]);

  const fetchSlides = async () => {
    try {
      const res = await fetch(`${API_URL}/slides`);
      const data = await res.json();
      setSlides(data);
    } catch (error) {
      console.error('Error fetching slides:', error);
    }
  };

  const fetchNavItems = async () => {
    try {
      const res = await fetch(`${API_URL}/nav-items`);
      const data = await res.json();
      setCustomNavItems(data);
      // Combine default and custom nav items
      setNavItems([...defaultNavItems, ...data]);
    } catch (error) {
      console.error('Error fetching nav items:', error);
      // Even if fetch fails, show default items
      setNavItems(defaultNavItems);
    }
  };

  const fetchItems = async () => {
    try {
      const res = await fetch(`${API_URL}/items`);
      const data = await res.json();
      setItems(data);
    } catch (error) {
      console.error('Error fetching items:', error);
    }
  };

  const fetchPublishers = async () => {
    try {
      const res = await fetch(`${API_URL}/publishers`);
      const data = await res.json();
      setPublishers(data);
    } catch (error) {
      console.error('Error fetching publishers:', error);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${API_URL}/settings`);
      const data = await res.json();
      if (data) setSettings(data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const fetchDefaultNavNames = async () => {
    try {
      const res = await fetch(`${API_URL}/default-nav-names`);
      const data = await res.json();
      if (data) {
        setDefaultNavNames(data);
      }
    } catch (error) {
      console.error('Error fetching default nav names:', error);
    }
  };

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`${API_URL}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setOrders(data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const handleAdminLogin = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await res.json();
      
      if (res.ok) {
        localStorage.setItem('adminToken', data.token);
        localStorage.setItem('adminUser', JSON.stringify(data));
        setAdminUser(data);
        setView('admin-dashboard');
      } else {
        alert(data.message);
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    setAdminUser(null);
    setView('home');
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
    if (!checkoutForm.phone1 || !checkoutForm.phone2 || !checkoutForm.address) {
      alert('Please fill all delivery details');
      return;
    }

    const phoneRegex = /^0\d{9}$/;
    if (!phoneRegex.test(checkoutForm.phone1) || !phoneRegex.test(checkoutForm.phone2)) {
      alert('Phone numbers must be 10 digits and start with 0');
      return;
    }

    try {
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: orderItems,
          totalAmount: calculateTotal(),
          courierCharge: settings.courierCharge,
          phone1: checkoutForm.phone1,
          phone2: checkoutForm.phone2,
          address: checkoutForm.address
        })
      });

      const data = await res.json();
      if (res.ok) {
        alert(`Order placed successfully! Order ID: ${data.orderId}`);
        setCart([]);
        setCheckoutForm({ phone1: '', phone2: '', address: '' });
        setView('home');
      }
    } catch (error) {
      alert('Error placing order: ' + error.message);
    }
  };

  const handleImageUpload = async (file, formSetter, fieldName) => {
    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        formSetter(prev => ({ ...prev, [fieldName]: data.url }));
      }
    } catch (error) {
      console.error('Upload error:', error);
    }
  };

  const handleSlideSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`${API_URL}/slides`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ image: slideForm.image })
      });

      if (res.ok) {
        fetchSlides();
        setSlideForm({ image: '', imageFile: null });
        alert('Slide added!');
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const deleteSlide = async (id) => {
    try {
      const token = localStorage.getItem('adminToken');
      await fetch(`${API_URL}/slides/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchSlides();
    } catch (error) {
      alert('Error deleting slide: ' + error.message);
    }
  };

  const handleNavSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`${API_URL}/nav-items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(navForm)
      });

      if (res.ok) {
        fetchNavItems();
        setNavForm({ name: '', type: 'simple' });
        alert('Nav item added!');
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const deleteNavItem = async (id) => {
    try {
      const token = localStorage.getItem('adminToken');
      await fetch(`${API_URL}/nav-items/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchNavItems();
    } catch (error) {
      alert('Error deleting nav item: ' + error.message);
    }
  };

  const handlePublisherSubmit = async (e) => {
    e.preventDefault();
    
    if (!publisherForm.name || publisherForm.grades.length === 0) {
      alert('Please enter publisher name and select at least one grade');
      return;
    }
    
    try {
      const token = localStorage.getItem('adminToken');
      const method = editingPublisher ? 'PUT' : 'POST';
      const url = editingPublisher 
        ? `${API_URL}/publishers/${editingPublisher._id}` 
        : `${API_URL}/publishers`;
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(publisherForm)
      });

      if (res.ok) {
        fetchPublishers();
        setPublisherForm({ name: '', grades: [] });
        setEditingPublisher(null);
        alert(editingPublisher ? 'Publisher updated!' : 'Publisher added!');
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleGradeToggle = (grade) => {
    setPublisherForm(prev => ({
      ...prev,
      grades: prev.grades.includes(grade)
        ? prev.grades.filter(g => g !== grade)
        : [...prev.grades, grade]
    }));
  };

  const handleItemSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('adminToken');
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
        setItemForm({ name: '', description: '', price: '', discount: 0, category: '', subcategory: '', publisher: '', grade: '', image: '', imageFile: null, stock: '' });
        setEditingItem(null);
        alert(editingItem ? 'Item updated!' : 'Item added!');
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const updateSettings = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      await fetch(`${API_URL}/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });
      alert('Settings updated!');
    } catch (error) {
      alert('Error updating settings: ' + error.message);
    }
  };

  const updateDefaultNavNames = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      await fetch(`${API_URL}/default-nav-names`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(defaultNavNames)
      });
      fetchDefaultNavNames();
      alert('Navigation names updated!');
    } catch (error) {
      alert('Error updating names: ' + error.message);
    }
  };

  const deletePublisher = async (id) => {
    if (!confirm('Delete this publisher? This will not delete books.')) return;
    try {
      const token = localStorage.getItem('adminToken');
      await fetch(`${API_URL}/publishers/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchPublishers();
    } catch (error) {
      alert('Error deleting publisher: ' + error.message);
    }
  };

  const deleteItem = async (id) => {
    if (!confirm('Delete this item?')) return;
    try {
      const token = localStorage.getItem('adminToken');
      await fetch(`${API_URL}/items/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchItems();
    } catch (error) {
      alert('Error deleting item: ' + error.message);
    }
  };

  if (view === 'admin-login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md">
          <h1 className="text-3xl font-bold text-center mb-6 text-gray-800">Admin Login</h1>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Username"
              className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
              value={authForm.username}
              onChange={e => setAuthForm({ ...authForm, username: e.target.value })}
            />
            <input
              type="password"
              placeholder="Password"
              className="w-full p-4 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
              value={authForm.password}
              onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
            />
            <button
              onClick={handleAdminLogin}
              className="w-full bg-blue-600 text-white p-4 rounded-xl font-semibold hover:bg-blue-700"
            >
              Login
            </button>
            <button
              onClick={() => setView('home')}
              className="w-full text-blue-600 hover:text-blue-800"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold cursor-pointer" onClick={() => setView('home')}>
              Vishwa BookShop
            </h1>
            
            <nav className="flex items-center gap-6">
              {navItems.map(item => (
                <button
                  key={item._id}
                  onClick={() => {
                    if (item.type === 'books') {
                      setView('books-grades');
                      setSelectedGrade(null);
                      setSelectedPublisher(null);
                    } else if (item.type === 'simple' || item.name === defaultNavNames.stationery) {
                      setView('stationery');
                    } else if (item.type === 'writing-books' || item.name === defaultNavNames.writingBooks) {
                      setView('writing-books');
                    } else {
                      setView('category');
                    }
                  }} 
                  className="hover:text-yellow-300 transition-colors font-medium"
                >
                  {item.name}
                </button>
              ))}
              
              {adminUser && (
                <button
                  onClick={() => {
                    setView('admin-dashboard');
                    fetchOrders();
                  }}
                  className="bg-white/20 px-4 py-2 rounded-full hover:bg-white/30"
                >
                  Dashboard
                </button>
              )}
              
              {adminUser && (
                <button
                  onClick={handleLogout}
                  className="bg-red-500 px-4 py-2 rounded-full hover:bg-red-600"
                >
                  <LogOut size={20} />
                </button>
              )}
              
              <button
                onClick={() => setView('cart')}
                className="relative bg-white/20 p-3 rounded-full hover:bg-white/30"
              >
                <ShoppingCart size={24} />
                {cart.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">
                    {cart.length}
                  </span>
                )}
              </button>
            </nav>
          </div>
        </div>
      </header>

      {view === 'home' && (
        <div className="container mx-auto px-4 py-8">
          <div className="relative h-96 bg-gray-200 rounded-2xl overflow-hidden mb-8">
            {slides.length > 0 ? (
              <>
                <img
                  src={slides[currentSlide].image}
                  alt="Slide"
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 p-3 rounded-full hover:bg-white"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 p-3 rounded-full hover:bg-white"
                >
                  <ChevronRight size={24} />
                </button>
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                  {slides.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentSlide(idx)}
                      className={`w-3 h-3 rounded-full ${idx === currentSlide ? 'bg-white' : 'bg-white/50'}`}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                No slides available
              </div>
            )}
          </div>
        </div>
      )}

      {view === 'stationery' && (
        <div className="container mx-auto px-4 py-8">
          <h2 className="text-3xl font-bold mb-8">Stationery</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.filter(item => item.category === 'Stationery').map(item => (
              <div key={item._id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all">
                <div className="relative">
                  <div className="h-48 bg-gray-200 flex items-center justify-center">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-6xl">✏️</span>
                    )}
                  </div>
                  {item.discount > 0 && (
                    <div className="absolute top-3 right-3 bg-red-500 text-white px-3 py-1 rounded-full font-bold shadow-lg">
                      -{item.discount}%
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-xl mb-2">{item.name}</h3>
                  <p className="text-gray-600 text-sm mb-4">{item.description}</p>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      {item.discount > 0 ? (
                        <div>
                          <span className="text-gray-400 line-through text-sm">Rs.{item.price}</span>
                          <span className="text-2xl font-bold text-blue-600 ml-2">
                            Rs.{(item.price * (1 - item.discount / 100)).toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-2xl font-bold text-blue-600">Rs.{item.price}</span>
                      )}
                    </div>
                    <span className="text-sm text-gray-500">Stock: {item.stock}</span>
                  </div>
                  <button
                    onClick={() => addToCart(item)}
                    disabled={item.stock === 0}
                    className={`w-full py-3 rounded-xl font-semibold ${
                      item.stock === 0
                        ? 'bg-gray-300 text-gray-500'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {item.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'writing-books' && (
        <div className="container mx-auto px-4 py-8">
          <h2 className="text-3xl font-bold mb-8">Writing Books</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.filter(item => item.category === 'Writing Books').map(item => (
              <div key={item._id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all">
                <div className="relative">
                  <div className="h-48 bg-gray-200 flex items-center justify-center">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-6xl">📓</span>
                    )}
                  </div>
                  {item.discount > 0 && (
                    <div className="absolute top-3 right-3 bg-red-500 text-white px-3 py-1 rounded-full font-bold shadow-lg">
                      -{item.discount}%
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-xl mb-2">{item.name}</h3>
                  <p className="text-gray-600 text-sm mb-4">{item.description}</p>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      {item.discount > 0 ? (
                        <div>
                          <span className="text-gray-400 line-through text-sm">Rs.{item.price}</span>
                          <span className="text-2xl font-bold text-blue-600 ml-2">
                            Rs.{(item.price * (1 - item.discount / 100)).toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-2xl font-bold text-blue-600">Rs.{item.price}</span>
                      )}
                    </div>
                    <span className="text-sm text-gray-500">Stock: {item.stock}</span>
                  </div>
                  <button
                    onClick={() => addToCart(item)}
                    disabled={item.stock === 0}
                    className={`w-full py-3 rounded-xl font-semibold ${
                      item.stock === 0
                        ? 'bg-gray-300 text-gray-500'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {item.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                  </button>
                </div>
              </div>
            ))}
            {items.filter(item => item.category === 'Writing Books').length === 0 && (
              <div className="col-span-full text-center py-16 text-gray-500">
                No writing books available yet
              </div>
            )}
          </div>
        </div>
      )}

      {view === 'books-grades' && (
        <div className="container mx-auto px-4 py-8">
          <h2 className="text-3xl font-bold mb-8 text-center">Select Your Grade</h2>
          
          {/* Kindergarten Section */}
          <div className="mb-12">
            <h3 className="text-2xl font-bold mb-6 text-pink-600 flex items-center gap-2">
              <span className="bg-pink-100 px-4 py-2 rounded-full">🎨 Kindergarten / Pre-School</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <button
                onClick={() => {
                  setSelectedGrade('Kindergarten');
                  setView('books-publishers');
                }}
                className="bg-gradient-to-br from-pink-400 to-rose-400 text-white p-10 rounded-2xl shadow-lg hover:shadow-2xl transform hover:scale-105 transition-all text-center font-bold text-2xl relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
                <div className="text-5xl mb-3">🎈</div>
                <div>Kindergarten</div>
              </button>
            </div>
          </div>

          {/* Primary Section */}
          <div className="mb-12">
            <h3 className="text-2xl font-bold mb-6 text-purple-600 flex items-center gap-2">
              <span className="bg-purple-100 px-4 py-2 rounded-full">🎒 Primary Education (1-5)</span>
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {grades.slice(1, 6).map(grade => (
                <button
                  key={grade}
                  onClick={() => {
                    setSelectedGrade(grade);
                    setView('books-publishers');
                  }}
                  className="bg-gradient-to-br from-purple-500 to-pink-500 text-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transform hover:scale-105 transition-all text-center font-bold text-xl relative overflow-hidden group"
                >
                  <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
                  <div className="text-4xl mb-2">📚</div>
                  <div>{grade}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Secondary Section (6-9) */}
          <div className="mb-12">
            <h3 className="text-2xl font-bold mb-6 text-blue-600 flex items-center gap-2">
              <span className="bg-blue-100 px-4 py-2 rounded-full">🎓 Junior Secondary (6-9)</span>
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {grades.slice(6, 10).map(grade => (
                <button
                  key={grade}
                  onClick={() => {
                    setSelectedGrade(grade);
                    setView('books-publishers');
                  }}
                  className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transform hover:scale-105 transition-all text-center font-bold text-xl relative overflow-hidden group"
                >
                  <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
                  <div className="text-4xl mb-2">📖</div>
                  <div>{grade}</div>
                </button>
              ))}
            </div>
          </div>

          {/* O/L Section (10-11) */}
          <div className="mb-12">
            <h3 className="text-2xl font-bold mb-6 text-green-600 flex items-center gap-2">
              <span className="bg-green-100 px-4 py-2 rounded-full">✍️ O/L (Ordinary Level 10-11)</span>
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {grades.slice(10, 12).map(grade => (
                <button
                  key={grade}
                  onClick={() => {
                    setSelectedGrade(grade);
                    setView('books-publishers');
                  }}
                  className="bg-gradient-to-br from-green-500 to-emerald-500 text-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transform hover:scale-105 transition-all text-center font-bold text-xl relative overflow-hidden group"
                >
                  <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
                  <div className="text-4xl mb-2">📝</div>
                  <div>{grade}</div>
                </button>
              ))}
            </div>
          </div>

          {/* A/L Section (12-13) */}
          <div>
            <h3 className="text-2xl font-bold mb-6 text-orange-600 flex items-center gap-2">
              <span className="bg-orange-100 px-4 py-2 rounded-full">🎯 A/L (Advanced Level 12-13)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {grades.slice(12, 14).map(grade => (
                <button
                  key={grade}
                  onClick={() => {
                    setSelectedGrade(grade);
                    setView('books-publishers');
                  }}
                  className="bg-gradient-to-br from-orange-500 to-red-500 text-white p-10 rounded-2xl shadow-lg hover:shadow-2xl transform hover:scale-105 transition-all text-center font-bold text-2xl relative overflow-hidden group"
                >
                  <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity"></div>
                  <div className="text-5xl mb-3">🏆</div>
                  <div>{grade}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {view === 'books-publishers' && selectedGrade && (
        <div className="container mx-auto px-4 py-8">
          <button
            onClick={() => setView('books-grades')}
            className="mb-4 flex items-center gap-2 text-blue-600 hover:text-blue-800 font-semibold"
          >
            <ChevronLeft size={20} /> Back to Grades
          </button>
          <h2 className="text-3xl font-bold mb-2">{selectedGrade}</h2>
          <p className="text-gray-600 mb-8">Select a publisher to view available books</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishers
              .filter(publisher => (publisher.grades || []).includes(selectedGrade))
              .map(publisher => {
              const bookCount = items.filter(item => item.grade === selectedGrade && item.publisher === publisher.name).length;
              return (
                <button
                  key={publisher._id}
                  onClick={() => {
                    setSelectedPublisher(publisher.name);
                    setView('books-items');
                  }}
                  className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all text-left relative overflow-hidden group"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform"></div>
                  <div className="relative">
                    <div className="text-4xl mb-3">📚</div>
                    <h3 className="font-bold text-xl text-gray-800 mb-2">{publisher.name}</h3>
                    <p className="text-sm text-gray-600">{bookCount} {bookCount === 1 ? 'book' : 'books'} available</p>
                  </div>
                </button>
              );
            })}
            {publishers.length === 0 && (
              <div className="col-span-full text-center py-16 bg-white rounded-2xl">
                <p className="text-gray-500 text-xl">No publishers available yet</p>
                <p className="text-gray-400 text-sm mt-2">Admin needs to add publishers first</p>
              </div>
            )}
          </div>
        </div>
      )}

      {view === 'books-items' && selectedGrade && selectedPublisher && (
        <div className="container mx-auto px-4 py-8">
          <button
            onClick={() => setView('books-publishers')}
            className="mb-4 flex items-center gap-2 text-blue-600 hover:text-blue-800 font-semibold"
          >
            <ChevronLeft size={20} /> Back to Publishers
          </button>
          <div className="mb-8">
            <h2 className="text-3xl font-bold mb-2">{selectedGrade} - {selectedPublisher}</h2>
            <p className="text-gray-600">Browse and add books to your cart</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.filter(item => item.grade === selectedGrade && item.publisher === selectedPublisher).map(item => (
              <div key={item._id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all">
                <div className="relative">
                  <div className="h-48 bg-gray-200 flex items-center justify-center">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-6xl">📚</span>
                    )}
                  </div>
                  {item.discount > 0 && (
                    <div className="absolute top-3 right-3 bg-red-500 text-white px-3 py-1 rounded-full font-bold shadow-lg">
                      -{item.discount}%
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-xl mb-2">{item.name}</h3>
                  <p className="text-gray-600 text-sm mb-4">{item.description}</p>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      {item.discount > 0 ? (
                        <div>
                          <span className="text-gray-400 line-through text-sm">Rs.{item.price}</span>
                          <span className="text-2xl font-bold text-blue-600 ml-2">
                            Rs.{(item.price * (1 - item.discount / 100)).toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-2xl font-bold text-blue-600">Rs.{item.price}</span>
                      )}
                    </div>
                    <span className="text-sm text-gray-500">Stock: {item.stock}</span>
                  </div>
                  <button
                    onClick={() => addToCart(item)}
                    disabled={item.stock === 0}
                    className={`w-full py-3 rounded-xl font-semibold ${
                      item.stock === 0
                        ? 'bg-gray-300 text-gray-500'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {item.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                  </button>
                </div>
              </div>
            ))}
            {items.filter(item => item.grade === selectedGrade && item.publisher === selectedPublisher).length === 0 && (
              <div className="col-span-full text-center py-16 bg-white rounded-2xl">
                <div className="text-6xl mb-4">📚</div>
                <p className="text-gray-500 text-xl">No books available for this selection</p>
                <p className="text-gray-400 text-sm mt-2">Check back later or try another publisher</p>
              </div>
            )}
          </div>
        </div>
      )}

      {view === 'cart' && (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <h2 className="text-3xl font-bold mb-8">Shopping Cart</h2>
          
          {cart.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl shadow-lg">
              <ShoppingCart size={64} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500 text-xl">Your cart is empty</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map(item => {
                const finalPrice = item.price * (1 - item.discount / 100);
                return (
                  <div key={item._id} className="bg-white rounded-2xl shadow-lg p-6 flex items-center gap-6">
                    <div className="w-24 h-24 bg-gray-200 rounded-xl flex items-center justify-center shrink-0">
                      {item.image ? <img src={item.image} alt={item.name} className="w-full h-full object-cover rounded-xl" /> : '📚'}
                    </div>
                    
                    <div className="flex-1">
                      <h3 className="font-bold text-xl">{item.name}</h3>
                      <div className="mt-2">
                        {item.discount > 0 ? (
                          <div>
                            <span className="text-red-500 font-semibold mr-2">-{item.discount}%</span>
                            <span className="text-lg font-bold text-blue-600">Rs.{finalPrice.toFixed(2)}</span>
                            <span className="text-gray-400 line-through ml-2">Rs.{item.price}</span>
                          </div>
                        ) : (
                          <span className="text-lg font-bold text-blue-600">Rs.{finalPrice.toFixed(2)}</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 bg-gray-100 rounded-xl p-2">
                        <button
                          onClick={() => updateCartQuantity(item._id, -1)}
                          className="w-8 h-8 bg-white rounded-lg flex items-center justify-center"
                        >
                          <Minus size={16} />
                        </button>
                        <span className="w-12 text-center font-bold">{item.quantity}</span>
                        <button
                          onClick={() => updateCartQuantity(item._id, 1)}
                          className="w-8 h-8 bg-white rounded-lg flex items-center justify-center"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                      
                      <div className="text-right min-w-24">
                        <p className="text-xl font-bold text-blue-600">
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
              
              <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
                <h3 className="text-xl font-bold mb-4">Delivery Details</h3>
                <input
                  type="tel"
                  placeholder="Phone Number 1 (10 digits, start with 0)"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
                  value={checkoutForm.phone1}
                  onChange={e => setCheckoutForm({ ...checkoutForm, phone1: e.target.value })}
                  maxLength="10"
                />
                <input
                  type="tel"
                  placeholder="Phone Number 2 (10 digits, start with 0)"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
                  value={checkoutForm.phone2}
                  onChange={e => setCheckoutForm({ ...checkoutForm, phone2: e.target.value })}
                  maxLength="10"
                />
                <textarea
                  placeholder="Delivery Address"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
                  rows="3"
                  value={checkoutForm.address}
                  onChange={e => setCheckoutForm({ ...checkoutForm, address: e.target.value })}
                />
                
                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-lg">
                    <span>Subtotal:</span>
                    <span className="font-bold">Rs.{calculateTotal().toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg">
                    <span>Courier Charges:</span>
                    <span className="font-bold">{settings.courierCharge > 0 ? `Rs.${settings.courierCharge.toFixed(2)}` : 'Not Included'}</span>
                  </div>
                  <div className="flex justify-between text-2xl font-bold text-blue-600 border-t pt-2">
                    <span>Total:</span>
                    <span>Rs.{(calculateTotal() + settings.courierCharge).toFixed(2)}</span>
                  </div>
                </div>
                
                <button
                  onClick={placeOrder}
                  className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-700"
                >
                  Place Order
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {view === 'admin-dashboard' && adminUser && (
        <div className="container mx-auto px-4 py-8">
          <div className="grid lg:grid-cols-3 gap-6 mb-8">
            <button
              onClick={() => setView('admin-slides')}
              className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl text-center"
            >
              <h3 className="text-xl font-bold">Manage Slides</h3>
            </button>
            <button
              onClick={() => setView('admin-nav')}
              className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl text-center"
            >
              <h3 className="text-xl font-bold">Manage Navigation</h3>
            </button>
            <button
              onClick={() => setView('admin-publishers')}
              className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl text-center"
            >
              <h3 className="text-xl font-bold">Manage Publishers</h3>
            </button>
            <button
              onClick={() => setView('admin-items')}
              className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl text-center"
            >
              <h3 className="text-xl font-bold">Manage Items</h3>
            </button>
            <button
              onClick={() => setView('admin-settings')}
              className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl text-center"
            >
              <h3 className="text-xl font-bold">Settings</h3>
            </button>
            <button
              onClick={() => {
                setView('admin-orders');
                fetchOrders();
              }}
              className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl text-center"
            >
              <h3 className="text-xl font-bold">View Orders</h3>
            </button>
          </div>
        </div>
      )}

      {view === 'admin-slides' && adminUser && (
        <div className="container mx-auto px-4 py-8">
          <button onClick={() => setView('admin-dashboard')} className="mb-4 text-blue-600 hover:text-blue-800">
            ← Back to Dashboard
          </button>
          <h2 className="text-3xl font-bold mb-8">Manage Slides</h2>
          
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-6">Add New Slide</h3>
              <form onSubmit={handleSlideSubmit} className="space-y-4">
                <input
                  type="text"
                  placeholder="Image URL"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
                  value={slideForm.image}
                  onChange={e => setSlideForm({ ...slideForm, image: e.target.value })}
                />
                <div className="text-center text-gray-500">OR</div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => handleImageUpload(e.target.files[0], setSlideForm, 'image')}
                  className="w-full p-3 border-2 border-gray-200 rounded-xl"
                />
                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700"
                >
                  Add Slide
                </button>
              </form>
            </div>
            
            <div>
              <h3 className="text-xl font-bold mb-4">Current Slides</h3>
              <div className="space-y-3">
                {slides.map(slide => (
                  <div key={slide._id} className="bg-white rounded-xl shadow p-4 flex items-center gap-4">
                    <img src={slide.image} alt="Slide" className="w-24 h-24 object-cover rounded-lg" />
                    <button
                      onClick={() => deleteSlide(slide._id)}
                      className="ml-auto px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'admin-nav' && adminUser && (
        <div className="container mx-auto px-4 py-8">
          <button onClick={() => setView('admin-dashboard')} className="mb-4 text-blue-600 hover:text-blue-800">
            ← Back to Dashboard
          </button>
          <h2 className="text-3xl font-bold mb-8">Manage Navigation</h2>
          
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-6">Add Navigation Item</h3>
              <form onSubmit={handleNavSubmit} className="space-y-4">
                <input
                  type="text"
                  placeholder="Item Name"
                  required
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
                  value={navForm.name}
                  onChange={e => setNavForm({ ...navForm, name: e.target.value })}
                />
                <select
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
                  value={navForm.type}
                  onChange={e => setNavForm({ ...navForm, type: e.target.value })}
                >
                  <option value="simple">Simple</option>
                  <option value="books">Books (with grades)</option>
                </select>
                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700"
                >
                  Add Item
                </button>
              </form>
            </div>
            
            <div>
              <h3 className="text-xl font-bold mb-4">Custom Nav Items</h3>
              <p className="text-sm text-gray-600 mb-4">{defaultNavNames.books}, {defaultNavNames.stationery}, and {defaultNavNames.writingBooks} are default items (can only edit names in Settings). Add additional navigation items below:</p>
              <div className="space-y-3">
                {customNavItems.map(item => (
                  <div key={item._id} className="bg-white rounded-xl shadow p-4 flex items-center justify-between">
                    <div>
                      <p className="font-bold">{item.name}</p>
                      <p className="text-sm text-gray-600">{item.type}</p>
                    </div>
                    <button
                      onClick={() => deleteNavItem(item._id)}
                      className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {customNavItems.length === 0 && (
                  <p className="text-gray-500 text-center py-4">No custom navigation items yet</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'admin-publishers' && adminUser && (
        <div className="container mx-auto px-4 py-8">
          <button onClick={() => setView('admin-dashboard')} className="mb-4 text-blue-600 hover:text-blue-800">
            ← Back to Dashboard
          </button>
          <h2 className="text-3xl font-bold mb-8">Manage Publishers</h2>
          
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Add/Edit Publisher Form */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-6">
                {editingPublisher ? 'Edit Publisher' : 'Add Publisher'}
              </h3>
              <form onSubmit={handlePublisherSubmit} className="space-y-4">
                <input
                  type="text"
                  placeholder="Publisher Name"
                  required
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none"
                  value={publisherForm.name}
                  onChange={e => setPublisherForm({ ...publisherForm, name: e.target.value })}
                />
                
                {/* Grade Selection */}
                <div>
                  <label className="block text-sm font-medium mb-3 text-gray-700">
                    Select Grades * (Choose all grades this publisher serves)
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto p-2 border-2 border-gray-200 rounded-xl">
                    {grades.map(grade => (
                      <button
                        key={grade}
                        type="button"
                        onClick={() => handleGradeToggle(grade)}
                        className={`p-2 rounded-lg text-sm font-medium transition-all ${
                          publisherForm.grades.includes(grade)
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {grade}
                      </button>
                    ))}
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    Selected: {publisherForm.grades.length} grade{publisherForm.grades.length !== 1 ? 's' : ''}
                  </p>
                </div>
                
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700"
                  >
                    {editingPublisher ? 'Update' : 'Add'} Publisher
                  </button>
                  {editingPublisher && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPublisher(null);
                        setPublisherForm({ name: '', grades: [] });
                      }}
                      className="px-4 bg-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
            
            {/* Publishers List */}
            <div>
              <h3 className="text-xl font-bold mb-4">Current Publishers</h3>
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {publishers.map(pub => (
                  <div key={pub._id} className="bg-white rounded-xl shadow p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-lg">{pub.name}</h4>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setEditingPublisher(pub);
                            setPublisherForm({ name: pub.name, grades: pub.grades || [] });
                          }}
                          className="px-3 py-1 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deletePublisher(pub._id)}
                          className="px-3 py-1 bg-red-500 text-white text-sm rounded-lg hover:bg-red-600"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(pub.grades || []).sort().map(grade => (
                        <span
                          key={grade}
                          className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs"
                        >
                          {grade}
                        </span>
                      ))}
                    </div>
                    {(!pub.grades || pub.grades.length === 0) && (
                      <p className="text-sm text-gray-500 italic">No grades assigned</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'admin-items' && adminUser && (
        <div className="container mx-auto px-4 py-8">
          <button onClick={() => setView('admin-dashboard')} className="mb-4 text-blue-600 hover:text-blue-800">
            ← Back to Dashboard
          </button>
          <h2 className="text-3xl font-bold mb-8">Manage Items</h2>
          
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-6">{editingItem ? 'Edit Item' : 'Add Item'}</h3>
              <form onSubmit={handleItemSubmit} className="space-y-4">
                <input
                  type="text"
                  placeholder="Item Name"
                  required
                  className="w-full p-3 border-2 border-gray-200 rounded-xl"
                  value={itemForm.name}
                  onChange={e => setItemForm({ ...itemForm, name: e.target.value })}
                />
                <textarea
                  placeholder="Description"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl"
                  rows="3"
                  value={itemForm.description}
                  onChange={e => setItemForm({ ...itemForm, description: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Price"
                  required
                  className="w-full p-3 border-2 border-gray-200 rounded-xl"
                  value={itemForm.price}
                  onChange={e => setItemForm({ ...itemForm, price: e.target.value })}
                />
                <input
                  type="number"
                  placeholder="Discount %"
                  min="0"
                  max="100"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl"
                  value={itemForm.discount}
                  onChange={e => setItemForm({ ...itemForm, discount: e.target.value })}
                />
                <select
                  required
                  className="w-full p-3 border-2 border-gray-200 rounded-xl"
                  value={itemForm.category}
                  onChange={e => setItemForm({ ...itemForm, category: e.target.value })}
                >
                  <option value="">Select Category</option>
                  <option value="Books">Books</option>
                  <option value="Stationery">Stationery</option>
                  <option value="Writing Books">Writing Books</option>
                </select>
                
                {itemForm.category === 'Books' && (
                  <>
                    <select
                      required
                      className="w-full p-3 border-2 border-gray-200 rounded-xl"
                      value={itemForm.grade}
                      onChange={e => setItemForm({ ...itemForm, grade: e.target.value })}
                    >
                      <option value="">Select Grade</option>
                      {grades.map(grade => (
                        <option key={grade} value={grade}>{grade}</option>
                      ))}
                    </select>
                    <select
                      required
                      className="w-full p-3 border-2 border-gray-200 rounded-xl"
                      value={itemForm.publisher}
                      onChange={e => setItemForm({ ...itemForm, publisher: e.target.value })}
                    >
                      <option value="">Select Publisher</option>
                      {publishers.map(pub => (
                        <option key={pub._id} value={pub.name}>{pub.name}</option>
                      ))}
                    </select>
                  </>
                )}
                <input
                  type="text"
                  placeholder="Image URL"
                  className="w-full p-3 border-2 border-gray-200 rounded-xl"
                  value={itemForm.image}
                  onChange={e => setItemForm({ ...itemForm, image: e.target.value })}
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => handleImageUpload(e.target.files[0], setItemForm, 'image')}
                  className="w-full p-3 border-2 border-gray-200 rounded-xl"
                />
                <input
                  type="number"
                  placeholder="Stock"
                  required
                  className="w-full p-3 border-2 border-gray-200 rounded-xl"
                  value={itemForm.stock}
                  onChange={e => setItemForm({ ...itemForm, stock: e.target.value })}
                />
                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700"
                >
                  {editingItem ? 'Update' : 'Add'} Item
                </button>
              </form>
            </div>
            
            <div>
              <h3 className="text-xl font-bold mb-4">Current Items</h3>
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {items.map(item => (
                  <div key={item._id} className="bg-white rounded-xl shadow p-4">
                    <h4 className="font-bold">{item.name}</h4>
                    <p className="text-sm text-gray-600">
                      {item.category === 'Books' ? `${item.grade} - ${item.publisher}` : item.category}
                    </p>
                    <p className="text-sm">
                      Price: Rs.{item.price}
                      {item.discount > 0 && <span className="text-red-500 ml-2">(-{item.discount}%)</span>}
                    </p>
                    <div className="flex gap-2 mt-2">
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

      {view === 'admin-settings' && adminUser && (
        <div className="container mx-auto px-4 py-8 max-w-2xl">
          <button onClick={() => setView('admin-dashboard')} className="mb-4 text-blue-600 hover:text-blue-800">
            ← Back to Dashboard
          </button>
          <h2 className="text-3xl font-bold mb-8">Settings</h2>
          
          <div className="bg-white rounded-2xl shadow-lg p-6 space-y-6">
            <div>
              <h3 className="text-xl font-bold mb-4">Default Navigation Names</h3>
              <p className="text-sm text-gray-600 mb-4">Customize the names of default navigation items (functionality remains the same)</p>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-2">Books Section Name</label>
                  <input
                    type="text"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl"
                    value={defaultNavNames.books}
                    onChange={e => setDefaultNavNames({ ...defaultNavNames, books: e.target.value })}
                    placeholder="e.g., Books, පොත්, புத்தகங்கள்"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Stationery Section Name</label>
                  <input
                    type="text"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl"
                    value={defaultNavNames.stationery}
                    onChange={e => setDefaultNavNames({ ...defaultNavNames, stationery: e.target.value })}
                    placeholder="e.g., Stationery, ලිපි ද්‍රව්‍ය"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Writing Books Section Name</label>
                  <input
                    type="text"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl"
                    value={defaultNavNames.writingBooks}
                    onChange={e => setDefaultNavNames({ ...defaultNavNames, writingBooks: e.target.value })}
                    placeholder="e.g., Writing Books, ලිවීමේ පොත්"
                  />
                </div>
              </div>
              
              <button
                onClick={updateDefaultNavNames}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 mt-4"
              >
                Update Navigation Names
              </button>
            </div>
            
            <div className="border-t pt-6">
              <h3 className="text-xl font-bold mb-4">General Settings</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Slide Duration (milliseconds)</label>
                  <input
                    type="number"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl"
                    value={settings.slideDuration}
                    onChange={e => setSettings({ ...settings, slideDuration: parseInt(e.target.value) })}
                  />
                  <p className="text-sm text-gray-500 mt-1">Current: {settings.slideDuration / 1000} seconds</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Courier Charge (Rs.)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl"
                    value={settings.courierCharge}
                    onChange={e => setSettings({ ...settings, courierCharge: parseFloat(e.target.value) || 0 })}
                  />
                  <p className="text-sm text-gray-500 mt-1">Set to 0 if not included</p>
                </div>
                
                <button
                  onClick={updateSettings}
                  className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700"
                >
                  Save General Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'admin-orders' && adminUser && (
        <div className="container mx-auto px-4 py-8">
          <button onClick={() => setView('admin-dashboard')} className="mb-4 text-blue-600 hover:text-blue-800">
            ← Back to Dashboard
          </button>
          <h2 className="text-3xl font-bold mb-8">Orders</h2>
          
          <div className="space-y-4">
            {orders.map(order => (
              <div key={order._id} className="bg-white rounded-2xl shadow-lg p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-2xl font-bold text-blue-600">{order.orderId}</h3>
                    <p className="text-gray-600 mt-2">Phone: {order.phone1}, {order.phone2}</p>
                    <p className="text-gray-600">Address: {order.address}</p>
                    <p className="text-sm text-gray-500">{new Date(order.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-blue-600">Rs.{order.totalAmount.toFixed(2)}</p>
                    <p className="text-sm text-gray-500">+ Courier: Rs.{order.courierCharge}</p>
                  </div>
                </div>
                
                <div className="border-t pt-4">
                  <h4 className="font-semibold mb-3">Items:</h4>
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between bg-gray-50 p-3 rounded-lg mb-2">
                      <span>{item.name} x{item.quantity}</span>
                      <span className="font-bold">Rs.{item.finalPrice.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;