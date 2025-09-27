const axios = require('axios');

class HttpClient {
  constructor() {
    this.userService = axios.create({
      baseURL: process.env.USER_SERVICE_URL || 'http://localhost:3001',
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    this.postService = axios.create({
      baseURL: process.env.POST_SERVICE_URL || 'http://localhost:3002',
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Add error handling interceptors
    this.setupInterceptors(this.userService, 'User Service');
    this.setupInterceptors(this.postService, 'Post Service');
  }

  setupInterceptors(service, serviceName) {
    service.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error(`${serviceName} Error:`, error.message);
        return Promise.resolve({ data: null });
      }
    );
  }

  async getUser(userId) {
    try {
      const response = await this.userService.get(`/users/${userId}`);
      return response.data || { user: null };
    } catch (error) {
      console.error('Error fetching user:', error.message);
      return { user: null };
    }
  }

  async getPost(postId) {
    try {
      const response = await this.postService.get(`/posts/${postId}`);
      return response.data || { post: null };
    } catch (error) {
      console.error('Error fetching post:', error.message);
      return { post: null };
    }
  }
}

module.exports = new HttpClient();