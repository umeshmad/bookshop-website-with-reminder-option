const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const TelegramBot = require('node-telegram-bot-api');
const multer = require('multer');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

const JWT_SECRET = 'your-secret-key-change-in-production';
const TELEGRAM_BOT_TOKEN = '8389447122:AAGdQ96Yzl2f_aOSl41SVfh_bUwViHGRjXA';
const TELEGRAM_CHAT_ID = '1287972047';

const bot = new TelegramBot(TELEGRAM_BOT_TOKEN, { polling: false });

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

mongoose.connect('mongodb+srv://vishwaBookshop:12345@cluster0.3f1xjrv.mongodb.net/bookshop?retryWrites=true&w=majority');

// Schemas
const adminSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const slideSchema = new mongoose.Schema({
  image: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const navItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, default: 'simple' },
  order: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const publisherSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  grades: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
});

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  category: String,
  subcategory: String,
  grade: String,
  publisher: String,
  image: String,
  stock: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  phone1: { type: String, required: true },
  phone2: { type: String, required: true },
  address: { type: String, required: true },
  items: [{
    itemId: String,
    name: String,
    price: Number,
    discount: Number,
    quantity: Number,
    finalPrice: Number
  }],
  totalAmount: { type: Number, required: true },
  courierCharge: { type: Number, default: 0 },
  status: { type: String, default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

const settingsSchema = new mongoose.Schema({
  slideDuration: { type: Number, default: 5000 },
  courierCharge: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now }
});

const defaultNavNamesSchema = new mongoose.Schema({
  books: { type: String, default: 'Books' },
  stationery: { type: String, default: 'Stationery' },
  writingBooks: { type: String, default: 'Writing Books' },
  updatedAt: { type: Date, default: Date.now }
});

const Admin = mongoose.model('Admin', adminSchema);
const Slide = mongoose.model('Slide', slideSchema);
const NavItem = mongoose.model('NavItem', navItemSchema);
const Publisher = mongoose.model('Publisher', publisherSchema);
const Item = mongoose.model('Item', itemSchema);
const Order = mongoose.model('Order', orderSchema);
const Settings = mongoose.model('Settings', settingsSchema);
const DefaultNavNames = mongoose.model('DefaultNavNames', defaultNavNamesSchema);

const initializeDatabase = async () => {
  try {
    console.log('🔍 Checking database...');

    const adminExists = await Admin.findOne({ username: 'admin' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await Admin.create({ username: 'admin', password: hashedPassword });
      console.log('✅ Admin created - Username: admin, Password: admin123');
    }

    const slideCount = await Slide.countDocuments();
    if (slideCount === 0) {
      await Slide.insertMany([
        { image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1200&h=400&fit=crop' },
        { image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=1200&h=400&fit=crop' },
        { image: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=1200&h=400&fit=crop' }
      ]);
      console.log('✅ Sample slides added');
    }

    const publisherCount = await Publisher.countDocuments();
    if (publisherCount === 0) {
      await Publisher.insertMany([
        { name: 'Sarasavi Publishers', grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5'] },
        { name: 'Vijitha Yapa', grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'] },
        { name: 'Educational Publications', grades: ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11'] },
        { name: 'Gunasena Publishers', grades: ['Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Grade 13'] },
        { name: 'Samayawardhana', grades: ['Grade 10', 'Grade 11', 'Grade 12', 'Grade 13'] }
      ]);
      console.log('✅ Publishers added with grade assignments');
    }

    const settingsExists = await Settings.findOne();
    if (!settingsExists) {
      await Settings.create({
        slideDuration: 5000,
        courierCharge: 350
      });
      console.log('✅ Default settings added');
    }

    const navNamesExists = await DefaultNavNames.findOne();
    if (!navNamesExists) {
      await DefaultNavNames.create({
        books: 'Books',
        stationery: 'Stationery',
        writingBooks: 'Writing Books'
      });
      console.log('✅ Default navigation names added');
    }

    const itemCount = await Item.countDocuments();
    if (itemCount === 0) {
      const sampleBooks = [
        // Kindergarten Books
        { name: 'ABC Learning Book', description: 'Colorful alphabet learning for kids', price: 180, category: 'Books', grade: 'Kindergarten', publisher: 'Educational Publications', image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=300&h=400&fit=crop', stock: 60 },
        { name: 'Numbers 1-20 Activity Book', description: 'Fun counting activities', price: 150, category: 'Books', grade: 'Kindergarten', publisher: 'Sarasavi Publishers', image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=300&h=400&fit=crop', stock: 55 },
        { name: 'Colors and Shapes', description: 'Learn colors and basic shapes', price: 160, category: 'Books', grade: 'Kindergarten', publisher: 'Vijitha Yapa', image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=400&fit=crop', stock: 50 },
        
        // Grade 1 Books
        { name: 'Sinhala Textbook Grade 1', description: 'Official Sinhala language textbook', price: 250, category: 'Books', grade: 'Grade 1', publisher: 'Educational Publications', image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=400&fit=crop', stock: 50 },
        { name: 'Mathematics Grade 1', description: 'Basic mathematics for beginners', price: 200, category: 'Books', grade: 'Grade 1', publisher: 'Educational Publications', image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=300&h=400&fit=crop', stock: 45 },
        { name: 'English Workbook Grade 1', description: 'Interactive English learning', price: 180, category: 'Books', grade: 'Grade 1', publisher: 'Sarasavi Publishers', image: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=300&h=400&fit=crop', stock: 40 },
        
        // Grade 2 Books
        { name: 'Science Activity Book Grade 2', description: 'Hands-on science experiments', price: 300, category: 'Books', grade: 'Grade 2', publisher: 'Vijitha Yapa', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop', stock: 35 },
        { name: 'Social Studies Grade 2', description: 'Learn about society and culture', price: 220, category: 'Books', grade: 'Grade 2', publisher: 'Educational Publications', image: 'https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=300&h=400&fit=crop', stock: 30 },
        
        // Grade 5 Books
        { name: 'Mathematics Grade 5', description: 'Advanced math concepts', price: 450, category: 'Books', grade: 'Grade 5', publisher: 'Gunasena Publishers', image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=300&h=400&fit=crop', stock: 25 },
        { name: 'Science Grade 5', description: 'Comprehensive science curriculum', price: 500, category: 'Books', grade: 'Grade 5', publisher: 'Educational Publications', image: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=300&h=400&fit=crop', stock: 28 },
        { name: 'English Literature Grade 5', description: 'Classic English stories', price: 380, category: 'Books', grade: 'Grade 5', publisher: 'Sarasavi Publishers', image: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=300&h=400&fit=crop', stock: 20 },
        
        // Grade 10 Books
        { name: 'O/L Mathematics', description: 'Complete O/L math syllabus', price: 850, category: 'Books', grade: 'Grade 10', publisher: 'Samayawardhana', image: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=300&h=400&fit=crop', stock: 15 },
        { name: 'O/L Science - Biology', description: 'Biology for O/L students', price: 750, category: 'Books', grade: 'Grade 10', publisher: 'Gunasena Publishers', image: 'https://images.unsplash.com/photo-1532619675605-1ede6c2ed2b0?w=300&h=400&fit=crop', stock: 18 },
        
        // A/L Books
        { name: 'Combined Mathematics A/L', description: 'Advanced mathematics', price: 1200, discount: 10, category: 'Books', grade: 'A/L', publisher: 'Samayawardhana', image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=300&h=400&fit=crop', stock: 12 },
        { name: 'Physics A/L', description: 'Complete physics guide', price: 1100, discount: 15, category: 'Books', grade: 'A/L', publisher: 'Vijitha Yapa', image: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=300&h=400&fit=crop', stock: 10 },
        { name: 'Chemistry A/L', description: 'Comprehensive chemistry', price: 1050, category: 'Books', grade: 'A/L', publisher: 'Gunasena Publishers', image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=300&h=400&fit=crop', stock: 8 },
      ];

      const sampleStationery = [
        // Pens and Pencils
        { name: 'Ballpoint Pen - Blue (Pack of 10)', description: 'Smooth writing blue pens', price: 150, category: 'Stationery', image: 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=300&h=300&fit=crop', stock: 100 },
        { name: 'HB Pencils (Pack of 12)', description: 'Quality HB pencils for writing', price: 180, category: 'Stationery', image: 'https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?w=300&h=300&fit=crop', stock: 120 },
        { name: 'Colored Pencils (24 colors)', description: 'Vibrant colored pencils set', price: 450, discount: 10, category: 'Stationery', image: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=300&h=300&fit=crop', stock: 50 },
        
        // Notebooks
        { name: 'Ruled Notebook (200 pages)', description: 'Single ruled notebook', price: 120, category: 'Stationery', image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=300&h=300&fit=crop', stock: 80 },
        { name: 'Graph Book (100 pages)', description: 'Graph paper notebook', price: 100, category: 'Stationery', image: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=300&h=300&fit=crop', stock: 60 },
        { name: 'Drawing Book A4', description: 'White drawing pages', price: 200, category: 'Stationery', image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=300&h=300&fit=crop', stock: 45 },
        
        // Other Items
        { name: 'Geometry Set', description: 'Complete geometry instruments', price: 350, category: 'Stationery', image: 'https://images.unsplash.com/photo-1581235682260-c5e4d6d53a94?w=300&h=300&fit=crop', stock: 35 },
        { name: 'Scissors - Medium', description: 'Sharp school scissors', price: 80, category: 'Stationery', image: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=300&h=300&fit=crop', stock: 70 },
        { name: 'Glue Stick (40g)', description: 'Non-toxic glue stick', price: 60, category: 'Stationery', image: 'https://images.unsplash.com/photo-1611926653670-a559fb8e29bb?w=300&h=300&fit=crop', stock: 90 },
        { name: 'Eraser - White (Pack of 5)', description: 'Soft white erasers', price: 50, category: 'Stationery', image: 'https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?w=300&h=300&fit=crop', stock: 100 },
        { name: 'Sharpener - Double Hole', description: 'Metal double hole sharpener', price: 45, category: 'Stationery', image: 'https://images.unsplash.com/photo-1625127452052-1f0ffedc5df5?w=300&h=300&fit=crop', stock: 85 },
        { name: 'Highlighter Set (4 colors)', description: 'Fluorescent highlighters', price: 200, discount: 5, category: 'Stationery', image: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=300&h=300&fit=crop', stock: 40 },
        { name: 'Ruler - 30cm', description: 'Transparent plastic ruler', price: 35, category: 'Stationery', image: 'https://images.unsplash.com/photo-1597633425046-08f5110420c5?w=300&h=300&fit=crop', stock: 95 },
        { name: 'File Folders (Pack of 10)', description: 'Colored file folders', price: 250, category: 'Stationery', image: 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?w=300&h=300&fit=crop', stock: 55 },
        { name: 'School Bag - Blue', description: 'Durable school backpack', price: 1500, discount: 20, category: 'Stationery', image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=300&h=300&fit=crop', stock: 20 },
      ];

      const sampleWritingBooks = [
        { name: 'Single Line Exercise Book (80 pages)', description: 'Standard single ruled exercise book', price: 80, category: 'Writing Books', image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=300&h=400&fit=crop', stock: 150 },
        { name: 'Double Line Exercise Book (80 pages)', description: 'Double ruled for neat writing', price: 85, category: 'Writing Books', image: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=300&h=400&fit=crop', stock: 140 },
        { name: '4-Line Exercise Book (80 pages)', description: 'Four line ruled for primary students', price: 90, category: 'Writing Books', image: 'https://images.unsplash.com/photo-1544716278-e513176f20b5?w=300&h=400&fit=crop', stock: 120 },
        { name: 'Graph Book - 1cm Squares (100 pages)', description: 'Mathematics graph book', price: 110, category: 'Writing Books', image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=300&h=400&fit=crop', stock: 100 },
        { name: 'Plain Book (80 pages)', description: 'Blank pages for drawing and notes', price: 75, category: 'Writing Books', image: 'https://images.unsplash.com/photo-1551592697-38d5e665b6b3?w=300&h=400&fit=crop', stock: 90 },
        { name: 'Music Manuscript Book', description: 'Stave lined for music notation', price: 120, category: 'Writing Books', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop', stock: 60 },
        { name: 'Spiral Notebook A4 (200 pages)', description: 'Premium spiral bound notebook', price: 250, discount: 10, category: 'Writing Books', image: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=300&h=400&fit=crop', stock: 75 },
        { name: 'Practical Book (120 pages)', description: 'Thick practical book for science', price: 150, category: 'Writing Books', image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=300&h=400&fit=crop', stock: 80 },
        { name: 'Homework Diary', description: 'Daily homework recording book', price: 180, category: 'Writing Books', image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=400&fit=crop', stock: 95 },
        { name: 'Short Book (40 pages)', description: 'Small exercise book', price: 45, category: 'Writing Books', image: 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=300&h=400&fit=crop', stock: 200 },
      ];

      await Item.insertMany([...sampleBooks, ...sampleStationery, ...sampleWritingBooks]);
      console.log('✅ Sample items added (Books, Stationery & Writing Books)');
    }

    console.log('✨ Database initialization complete!');
    console.log('\n📋 Summary:');
    console.log('- Admin Login: admin / admin123');
    console.log('- Slides: 3 sample slides');
    console.log('- Publishers: 5 publishers');
    console.log('- Books: Multiple grades with different publishers');
    console.log('- Stationery: 15 different items');
    console.log('- Writing Books: 10 different types');
    console.log('- Courier Charge: Rs. 350 (can be changed in settings)');
    console.log('\n🚀 Ready to test!\n');

  } catch (error) {
    console.error('❌ Error initializing database:', error);
  }
};

const db = mongoose.connection;
db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.once('open', async () => {
  console.log('✅ Connected to MongoDB successfully');
  await initializeDatabase();
});

// Middleware
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'No token provided' });
    
    const decoded = jwt.verify(token, JWT_SECRET);
    req.adminId = decoded.adminId;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Admin routes
app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const admin = await Admin.findOne({ username });
    
    if (!admin) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const isValid = await bcrypt.compare(password, admin.password);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const token = jwt.sign({ adminId: admin._id }, JWT_SECRET);
    
    console.log(`Admin logged in: ${username}`);
    res.json({ token, username: admin.username });
  } catch (error) {
    console.error('Login error:', error);
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/admin/create', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    const existingAdmin = await Admin.findOne({ username });
    if (existingAdmin) {
      return res.status(400).json({ message: 'Admin already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = new Admin({ username, password: hashedPassword });
    await admin.save();
    
    console.log(`Admin created: ${username}`);
    res.status(201).json({ message: 'Admin created successfully' });
  } catch (error) {
    console.error('Error creating admin:', error);
    res.status(400).json({ message: error.message });
  }
});

// Slide routes
app.get('/api/slides', async (req, res) => {
  try {
    const slides = await Slide.find().sort({ createdAt: -1 });
    res.json(slides);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/slides', authMiddleware, async (req, res) => {
  try {
    const slide = new Slide(req.body);
    await slide.save();
    console.log('Slide added');
    res.status(201).json(slide);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/slides/:id', authMiddleware, async (req, res) => {
  try {
    await Slide.findByIdAndDelete(req.params.id);
    console.log('Slide deleted');
    res.json({ message: 'Slide deleted' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});


app.get('/api/nav-items', async (req, res) => {
  try {
    const navItems = await NavItem.find().sort({ order: 1 });
    res.json(navItems);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/nav-items', authMiddleware, async (req, res) => {
  try {
    const navItem = new NavItem(req.body);
    await navItem.save();
    console.log('Nav item added');
    res.status(201).json(navItem);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/nav-items/:id', authMiddleware, async (req, res) => {
  try {
    await NavItem.findByIdAndDelete(req.params.id);
    console.log('Nav item deleted');
    res.json({ message: 'Nav item deleted' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});


app.get('/api/publishers', async (req, res) => {
  try {
    const publishers = await Publisher.find().sort({ name: 1 });
    res.json(publishers);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/publishers', authMiddleware, async (req, res) => {
  try {
    const publisher = new Publisher({
      name: req.body.name,
      grades: req.body.grades || []
    });
    await publisher.save();
    console.log(`Publisher added: ${publisher.name} for grades: ${publisher.grades.join(', ')}`);
    res.status(201).json(publisher);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/publishers/:id', authMiddleware, async (req, res) => {
  try {
    const publisher = await Publisher.findByIdAndUpdate(
      req.params.id,
      {
        name: req.body.name,
        grades: req.body.grades
      },
      { new: true }
    );
    console.log(`Publisher updated: ${publisher.name}`);
    res.json(publisher);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/publishers/:id', authMiddleware, async (req, res) => {
  try {
    await Publisher.findByIdAndDelete(req.params.id);
    console.log('Publisher deleted');
    res.json({ message: 'Publisher deleted' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Item routes
app.get('/api/items', async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/items', authMiddleware, async (req, res) => {
  try {
    const item = new Item(req.body);
    await item.save();
    console.log(`Item added: ${item.name}`);
    res.status(201).json(item);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/items/:id', authMiddleware, async (req, res) => {
  try {
    const item = await Item.findByIdAndUpdate(req.params.id, req.body, { new: true });
    console.log(`Item updated: ${item.name}`);
    res.json(item);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/items/:id', authMiddleware, async (req, res) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    console.log(`Item deleted: ${item.name}`);
    res.json({ message: 'Item deleted' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Order routes
app.post('/api/orders', async (req, res) => {
  try {
    const orderId = 'ORD' + Date.now();
    
    const order = new Order({
      orderId,
      phone1: req.body.phone1,
      phone2: req.body.phone2,
      address: req.body.address,
      items: req.body.items,
      totalAmount: req.body.totalAmount,
      courierCharge: req.body.courierCharge || 0
    });
    
    await order.save();
    
    console.log(`Order placed: ${orderId}`);
    
    const courierInfo = req.body.courierCharge > 0 
      ? `*Courier Charge:* Rs.${req.body.courierCharge.toFixed(2)}`
      : '*Courier charges are NOT included*';
    
    const message = `*NEW ORDER RECEIVED!*\n\n` +
                   `*Order ID:* \`${orderId}\`\n` +
                   `*Phone 1:* ${req.body.phone1}\n` +
                   `*Phone 2:* ${req.body.phone2}\n` +
                   `*Address:* ${req.body.address}\n\n` +
                   `*Subtotal:* Rs.${req.body.totalAmount.toFixed(2)}\n` +
                   `${courierInfo}\n` +
                   `*Grand Total:* Rs.${(req.body.totalAmount + (req.body.courierCharge || 0)).toFixed(2)}\n\n` +
                   `*Items Ordered:*\n${req.body.items.map(item => 
                     `• ${item.name} x${item.quantity} - Rs.${item.finalPrice.toFixed(2)}`
                   ).join('\n')}`;
    
    bot.sendMessage(TELEGRAM_CHAT_ID, message, { parse_mode: 'Markdown' })
       .then(() => console.log('Telegram notification sent'))
       .catch(err => console.error('Telegram error:', err.message));
    
    res.status(201).json({ orderId, message: 'Order placed successfully!' });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/orders', authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/orders/:id/status', authMiddleware, async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    console.log(`Order ${order.orderId} status updated to: ${req.body.status}`);
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Settings routes
app.get('/api/settings', async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
      await settings.save();
    }
    res.json(settings);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/settings', authMiddleware, async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings(req.body);
    } else {
      settings.slideDuration = req.body.slideDuration;
      settings.courierCharge = req.body.courierCharge;
      settings.updatedAt = Date.now();
    }
    await settings.save();
    console.log('Settings updated');
    res.json(settings);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Default Nav Names routes
app.get('/api/default-nav-names', async (req, res) => {
  try {
    let navNames = await DefaultNavNames.findOne();
    if (!navNames) {
      navNames = new DefaultNavNames();
      await navNames.save();
    }
    res.json(navNames);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/default-nav-names', authMiddleware, async (req, res) => {
  try {
    let navNames = await DefaultNavNames.findOne();
    if (!navNames) {
      navNames = new DefaultNavNames(req.body);
    } else {
      navNames.books = req.body.books;
      navNames.stationery = req.body.stationery;
      navNames.writingBooks = req.body.writingBooks;
      navNames.updatedAt = Date.now();
    }
    await navNames.save();
    console.log('Default nav names updated');
    res.json(navNames);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Image upload route
app.post('/api/upload', upload.single('image'), (req, res) => {
  try {
    const url = `http://localhost:5000/uploads/${req.file.filename}`;
    res.json({ url });
  } catch (error) {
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

app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

const PORT = process.env.PORT || 5000;
app.post('/api/reset-database', async (req, res) => {
  try {
    console.log('🔄 Resetting database...');
    
    // Clear all collections
    await Admin.deleteMany({});
    await Slide.deleteMany({});
    await NavItem.deleteMany({});
    await Publisher.deleteMany({});
    await Item.deleteMany({});
    await Order.deleteMany({});
    await Settings.deleteMany({});
    await DefaultNavNames.deleteMany({});
    
    console.log('✅ All collections cleared');
    
    // Reinitialize
    await initializeDatabase();
    
    res.json({ 
      success: true, 
      message: 'Database reset and reinitialized successfully!' 
    });
  } catch (error) {
    console.error('❌ Error resetting database:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

app.listen(PORT, () => {
  console.log(`\n🌟 Server running on port ${PORT}`);
  console.log(`📍 API: http://localhost:${PORT}`);
  console.log(`🔐 Admin Panel: http://localhost:3000 (click Admin button)\n`);
});
