const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL, // e.g. https://yourapp.vercel.app
  credentials: true,                // allow cookies cross-origin
}));
app.use(express.json({ limit: '10mb' }));

// Routes
app.use('/auth', require('./routes/auth'));
app.use('/categories', require('./routes/categories'));
app.use('/chapters', require('./routes/chapters'));
app.use('/quiz', require('./routes/quiz'));
app.use('/progress', require('./routes/progress'));
app.use("/api/islamic", require("./routes/islamic"));
app.use("/", require("./routes/ibadah"));
// Health check
app.get('/', (req, res) => {
  res.json({ message: 'Islamic Learning Platform API is running' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });