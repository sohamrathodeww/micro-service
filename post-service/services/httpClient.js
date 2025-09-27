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
    
    this.commentService = axios.create({
      baseURL: process.env.COMMENT_SERVICE_URL || 'http://localhost:3003',
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Add error handling interceptors
    this.setupInterceptors(this.userService, 'User Service');
    this.setupInterceptors(this.commentService, 'Comment Service');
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

  async getPostComments(postId) {
    try {
      const response = await this.commentService.get(`/comments/post/${postId}`);
      return response.data || { comments: [], total: 0 };
    } catch (error) {
      console.error('Error fetching post comments:', error.message);
      return { comments: [], total: 0 };
    }
  }
}

module.exports = new HttpClient();