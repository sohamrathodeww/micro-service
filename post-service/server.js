const express = require('express');
const cors = require('cors');
require('dotenv').config();

const sequelize = require('./config/database');
const postRoutes = require('./routes/PostRoutes');

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/posts', postRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    service: 'Post Service', 
    status: 'running',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Start server
async function startServer() {
  try {
    // Test database connection
    await sequelize.authenticate();
    console.log('✅ Post Service database connected successfully');
    
    // Sync models (only in development)
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ alter: false });
    }
    
    app.listen(PORT, () => {
      console.log(`🚀 Post Service running on port ${PORT}`);
      console.log(`📚 API Documentation: http://localhost:${PORT}/posts`);
    });
  } catch (error) {
    console.error('❌ Unable to start Post Service:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Shutting down Post Service...');
  await sequelize.close();
  process.exit(0);
});

startServer();