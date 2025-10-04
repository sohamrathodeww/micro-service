const express = require('express');
const cors = require('cors');
require('dotenv').config();

const sequelize = require('./config/database');
const commentRoutes = require('./routes/commentRoutes');

const app = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/comments', commentRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    service: 'Comment Service', 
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
    console.log('✅ Comment Service database connected successfully');
    
    // Sync models (only in development)
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ alter: false });
    }
    
    app.listen(PORT, () => {
      console.log(`🚀 Comment Service running on port ${PORT}`);
      console.log(`📚 API Documentation: http://localhost:${PORT}/comments`);
    });
  } catch (error) {
    console.error('❌ Unable to start Comment Service:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Shutting down Comment Service...');
  await sequelize.close();
  process.exit(0);
});

startServer();