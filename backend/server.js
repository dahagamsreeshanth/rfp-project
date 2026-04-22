require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./db');

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/users', require('./routes/users'));

// Serve frontend static files
const frontendPath = path.join(__dirname, '..');
app.use(express.static(frontendPath, {
  index: 'index.html',
  // Don't serve backend folder as static
  setHeaders: (res, filePath) => {
    if (filePath.includes('backend')) {
      res.status(403);
    }
  }
}));

// Fallback: serve index.html for any non-API route
app.get(/^(?!\/api).*$/, (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
