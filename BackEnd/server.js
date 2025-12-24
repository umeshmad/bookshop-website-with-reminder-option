
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const TelegramBot = require('node-telegram-bot-api');

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = 'your-secret-key-change-in-production';

const TELEGRAM_BOT_TOKEN = '8389447122:AAGdQ96Yzl2f_aOSl41SVfh_bUwViHGRjXA';
const TELEGRAM_CHAT_ID = '1287972047';

const bot = new TelegramBot(TELEGRAM_BOT_TOKEN, { polling: false });

mongoose.connect('mongodb+srv://vishwaBookshop:12345@cluster0.3f1xjrv.mongodb.net/bookshop?retryWrites=true&w=majority');

const db = mongoose.connection;
db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.once('open', () => {
  console.log('Connected to MongoDB successfully');
});

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String, required: true },
  isAdmin: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  category: { type: String, required: true },
  image: String,
  stock: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  username: { type: String, required: true },
  userPhone: { type: String, required: true },
  items: [{
    itemId: String,
    name: String,
    price: Number,
    discount: Number,
    quantity: Number,
    finalPrice: Number
  }],
  totalAmount: { type: Number, required: true },
  status: { type: String, default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Item = mongoose.model('Item', itemSchema);
const Order = mongoose.model('Order', orderSchema);

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'No token provided' });
    
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    req.isAdmin = decoded.isAdmin;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

const adminMiddleware = (req, res, next) => {
  if (!req.isAdmin) {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

app.post('/api/register', async (req, res) => {
  try {
    const { username, password, phone } = req.body;
    
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: 'Username already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, password: hashedPassword, phone });
    await user.save();
    
    console.log(`New user registered: ${username}`);
    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const token = jwt.sign({ userId: user._id, isAdmin: user.isAdmin }, JWT_SECRET);
    
    console.log(`User logged in: ${username}`);
    res.json({ 
      token, 
      isAdmin: user.isAdmin, 
      username: user.username, 
      phone: user.phone 
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/items', async (req, res) => {
  try {
    const { category } = req.query;
    const filter = category ? { category } : {};
    const items = await Item.find(filter).sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    console.error('Error fetching items:', error);
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    const categories = await Item.distinct('category');
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/items', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const item = new Item(req.body);
    await item.save();
    
    console.log(`New item added: ${item.name}`);
    res.status(201).json(item);
  } catch (error) {
    console.error('Error adding item:', error);
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/items/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const item = await Item.findByIdAndUpdate(req.params.id, req.body, { new: true });
    
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    
    console.log(` Item updated: ${item.name}`);
    res.json(item);
  } catch (error) {
    console.error('Error updating item:', error);
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/items/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    
    console.log(`Item deleted: ${item.name}`);
    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    console.error('Error deleting item:', error);
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/orders', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const orderId = 'ORD' + Date.now();
    
    const order = new Order({
      orderId,
      username: user.username,
      userPhone: user.phone,
      items: req.body.items,
      totalAmount: req.body.totalAmount
    });
    
    await order.save();
    
    console.log(`New order placed: ${orderId} by ${user.username}`);
    
    const message = `*NEW ORDER RECEIVED!*\n\n` +
                   `*Order ID:* \`${orderId}\`\n` +
                   `*Customer:* ${user.username}\n` +
                   `*Phone:* ${user.phone}\n` +
                   `*Total Amount:* Rs.${req.body.totalAmount.toFixed(2)}\n\n` +
                   `*Items Ordered:*\n${req.body.items.map(item => 
                     `• ${item.name} x${item.quantity} - Rs.${item.finalPrice.toFixed(2)}`
                   ).join('\n')}\n\n` +
                   `Check your admin dashboard for full details!\n` +
                   `Contact: ${user.phone}`;
    
    bot.sendMessage(TELEGRAM_CHAT_ID, message, { parse_mode: 'Markdown' })
       .then(() => {
         console.log('Telegram notification sent successfully to admin');
       })
       .catch(err => {
         console.error('Telegram notification error:', err.message);
       });
    
    res.status(201).json({ 
      orderId, 
      message: 'Order placed successfully! Admin has been notified.' 
    });
    
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/orders', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { username, orderId } = req.query;
    let filter = {};
    
    if (username) filter.username = new RegExp(username, 'i');
    if (orderId) filter.orderId = new RegExp(orderId, 'i');
    
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/orders/my-orders', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const orders = await Order.find({ username: user.username }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error('Error fetching user orders:', error);
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/orders/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    console.log(`Order ${order.orderId} status updated to: ${status}`);
    

    if (status === 'completed' || status === 'cancelled') {
      const statusMessage = `*ORDER STATUS UPDATE*\n\n` +
                           `*Order ID:* \`${order.orderId}\`\n` +
                           `*Customer:* ${order.username}\n` +
                           `*New Status:* ${status.toUpperCase()}\n` +
                           `*Total:* Rs.${order.totalAmount.toFixed(2)}`;
      
      bot.sendMessage(TELEGRAM_CHAT_ID, statusMessage, { parse_mode: 'Markdown' })
         .catch(err => console.error('Telegram error:', err.message));
    }
    
    res.json(order);
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Vishwa BookShop API is running',
    telegram: 'Enabled',
    timestamp: new Date().toISOString()
  });
});

app.post('/api/create-admin', async (req, res) => {
  try {
    const { username, password, phone } = req.body;
    
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: 'Username already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const adminUser = new User({ 
      username, 
      password: hashedPassword, 
      phone,
      isAdmin: true
    });
    
    await adminUser.save();
    
    console.log(`✅ Admin account created: ${username}`);
    res.status(201).json({ 
      message: 'Admin account created successfully!',
      username: username,
      isAdmin: true
    });
  } catch (error) {
    console.error('Error creating admin:', error);
    res.status(400).json({ message: error.message });
  }
});

app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`
server is running
  `);
});