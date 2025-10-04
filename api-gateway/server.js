const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createProxyMiddleware } = require('http-proxy-middleware');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  }
});

app.use('/api/', limiter);

// Service URLs
const services = {
  user: process.env.USER_SERVICE_URL || 'http://localhost:3001',
  post: process.env.POST_SERVICE_URL || 'http://localhost:3002',
  comment: process.env.COMMENT_SERVICE_URL || 'http://localhost:3003'
};

// Logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Service health checks
app.get('/health', async (req, res) => {
  const axios = require('axios');
  
  const checkService = async (name, url) => {
    try {
      const response = await axios.get(`${url}/health`, { timeout: 2000 });
      return { name, status: 'healthy', data: response.data };
    } catch (error) {
      return { name, status: 'unhealthy', error: error.message };
    }
  };

  const serviceHealths = await Promise.all([
    checkService('user-service', services.user),
    checkService('post-service', services.post),
    checkService('comment-service', services.comment)
  ]);

  const allHealthy = serviceHealths.every(s => s.status === 'healthy');

  res.status(allHealthy ? 200 : 503).json({
    gateway: 'API Gateway',
    status: allHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    services: serviceHealths
  });
});

// Proxy configuration with error handling
const createProxy = (target, pathRewrite) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    onError: (err, req, res) => {
      console.error(`Proxy Error for ${target}:`, err.message);
      res.status(503).json({
        success: false,
        message: 'Service temporarily unavailable',
        service: target
      });
    },
    onProxyReq: (proxyReq, req, res) => {
      // Add custom headers if needed
      proxyReq.setHeader('X-Forwarded-By', 'API-Gateway');
    },
    onProxyRes: (proxyRes, req, res) => {
      // Log response status
      console.log(`[${req.method}] ${req.url} -> ${proxyRes.statusCode}`);
    }
  });
};

// User Service routes
app.use('/api/users', createProxy(services.user, {
  '^/api/users': '/users'
}));

// Post Service routes
app.use('/api/posts', createProxy(services.post, {
  '^/api/posts': '/posts'
}));

// Comment Service routes
app.use('/api/comments', createProxy(services.comment, {
  '^/api/comments': '/comments'
}));

// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Blog Microservices API Gateway',
    version: '1.0.0',
    endpoints: {
      users: '/api/users',
      posts: '/api/posts',
      comments: '/api/comments',
      health: '/health'
    },
    documentation: {
      users: {
        'GET /api/users': 'Get all users',
        'GET /api/users/:id': 'Get user by ID',
        'GET /api/users/:id/activity': 'Get user with posts and comments',
        'POST /api/users/register': 'Register new user',
        'POST /api/users/login': 'Login user'
      },
      posts: {
        'GET /api/posts': 'Get all posts',
        'GET /api/posts/:id': 'Get post by ID with comments',
        'GET /api/posts/user/:userId': 'Get posts by user',
        'GET /api/posts/featured': 'Get featured posts',
        'POST /api/posts': 'Create new post',
        'PUT /api/posts/:id': 'Update post',
        'DELETE /api/posts/:id': 'Delete post'
      },
      comments: {
        'GET /api/comments/post/:postId': 'Get comments for a post',
        'GET /api/comments/user/:userId': 'Get comments by user',
        'GET /api/comments/:id': 'Get comment by ID',
        'POST /api/comments': 'Create new comment',
        'PUT /api/comments/:id': 'Update comment',
        'DELETE /api/comments/:id': 'Delete comment'
      }
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Gateway Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal gateway error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log('═══════════════════════════════════════════════════════');
  console.log(`🚀 API Gateway running on port ${PORT}`);
  console.log('═══════════════════════════════════════════════════════');
  console.log('📍 Gateway URL: http://localhost:' + PORT);
  console.log('📍 Health Check: http://localhost:' + PORT + '/health');
  console.log('───────────────────────────────────────────────────────');
  console.log('📡 Proxying to services:');
  console.log(`   • User Service:    ${services.user}`);
  console.log(`   • Post Service:    ${services.post}`);
  console.log(`   • Comment Service: ${services.comment}`);
  console.log('═══════════════════════════════════════════════════════');
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down API Gateway...');
  process.exit(0);
});