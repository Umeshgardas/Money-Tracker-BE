const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 5000;

/* =======================
   Middleware
======================= */
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* =======================
   MongoDB Connection
======================= */
const MONGODB_URI =
  process.env.MONGODB_URI ||
  'mongodb://127.0.0.1:27017/money-lending-tracker';

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected successfully'))
  .catch((err) =>
    console.error('❌ MongoDB connection error:', err)
  );

/* =======================
   Routes
======================= */
app.use('/api', apiRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Money Lending Tracker API',
    version: '1.0.0',
    endpoints: {
      persons: '/api/persons',
      transactions: '/api/transactions'
    }
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    database:
      mongoose.connection.readyState === 1
        ? 'Connected'
        : 'Disconnected',
    timestamp: new Date().toISOString()
  });
});

/* =======================
   Error Handling
======================= */

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Something went wrong!',
    error:
      process.env.NODE_ENV === 'development'
        ? err.stack
        : undefined
  });
});

// 404 handler (IMPORTANT: no "*")
app.use((req, res) => {
  res.status(404).json({
    message: 'Endpoint not found'
  });
});

/* =======================
   Start Server
======================= */
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 MongoDB URI: ${MONGODB_URI}`);
  console.log(`🌐 API available at: http://localhost:${PORT}/api`);
});
