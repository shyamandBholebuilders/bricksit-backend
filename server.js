// Bricksit Backend API Server (Node.js + Express + MongoDB Atlas)
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Allows bricksit.co.in (Netlify) to communicate with this backend
app.use(express.json());

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@cluster0.ryynfq1.mongodb.net/bricksit?retryWrites=true&w=majority';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB Atlas successfully!'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

// ==================== DATABASE SCHEMAS ====================

// 1. User Schema (Customers logging in via Email or Mobile)
const userSchema = new mongoose.Schema({
  email: { type: String, default: '' },
  phone: { type: String, required: true },
  method: { type: String, enum: ['email', 'mobile'], default: 'mobile' },
  createdAt: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

// 2. Order Schema (Real construction material orders)
const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  customerName: { type: String, required: true },
  customerPhone: { type: String, required: true },
  customerEmail: { type: String, default: '' },
  deliveryAddress: { type: String, required: true },
  deliverySlot: { type: String, required: true },
  paymentMethod: { type: String, enum: ['upi', 'cod'], required: true },
  utrNumber: { type: String, default: '' },
  items: [
    {
      productId: String,
      title: String,
      qty: Number,
      price: Number
    }
  ],
  subtotal: Number,
  discount: Number,
  gst: Number,
  deliveryFee: Number,
  grandTotal: Number,
  status: {
    type: String,
    enum: ['Order Confirmed', 'Loaded on Truck', 'Out for Delivery', 'Arrived at Site'],
    default: 'Order Confirmed'
  },
  createdAt: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', orderSchema);

// ==================== API ROUTES ====================

// Health Check Route
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Bricksit Backend API is running!' });
});

// Save or Fetch User on Login
app.post('/api/users/login', async (req, res) => {
  try {
    const { email, phone, method } = req.body;
    if (!phone) {
      return res.status(400).json({ error: 'Mobile number is required' });
    }

    let user = await User.findOne({ phone });
    if (!user) {
      user = new User({ email: email || '', phone, method: method || 'mobile' });
      await user.save();
    } else if (email && !user.email) {
      user.email = email;
      await user.save();
    }

    res.status(200).json({ success: true, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to save user' });
  }
});

// Place a New Order
app.post('/api/orders', async (req, res) => {
  try {
    const orderData = req.body;
    const newOrder = new Order(orderData);
    await newOrder.save();
    res.status(201).json({ success: true, order: newOrder });
  } catch (err) {
    console.error('Order save error:', err);
    res.status(500).json({ error: 'Failed to place order' });
  }
});

// Admin Route: Get All Orders (Latest First)
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Bricksit server running on http://localhost:${PORT}`);
});
