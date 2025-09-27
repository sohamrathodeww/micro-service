const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Service URLs
const services = {
  users: 'http://localhost:3001',
  posts: 'http://localhost:3002'
};

// Proxy routes
app.use('/api/users', createProxyMiddleware({
  target: services.users,
  changeOrigin: true,
  pathRewrite: { '^/api/users': '/users' }
}));

app.use('/api/posts', createProxyMiddleware({
  target: services.posts,
  changeOrigin: true,
  pathRewrite: { '^/api/posts': '/posts' }
}));
// Health check
app.get('/health', (req, res) => {
  res.json({ 
    service: 'API Gateway', 
    status: 'running',
    services: services
  });
});

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});