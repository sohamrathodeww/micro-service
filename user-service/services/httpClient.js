const axios = require('axios');

class HttpClient {
  constructor() {
    this.postService = axios.create({
      baseURL: process.env.POST_SERVICE_URL || 'http://localhost:3002',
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
    this.setupInterceptors(this.postService, 'Post Service');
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

  async getUserPosts(userId) {
    try {
      const response = await this.postService.get(`/posts/user/${userId}`);
      return response.data || { posts: [], total: 0 };
    } catch (error) {
      console.error('Error fetching user posts:', error.message);
      return { posts: [], total: 0 };
    }
  }

  async getUserComments(userId) {
    try {
      const response = await this.commentService.get(`/comments/user/${userId}`);
      return response.data || { comments: [], total: 0 };
    } catch (error) {
      console.error('Error fetching user comments:', error.message);
      return { comments: [], total: 0 };
    }
  }
}

module.exports = new HttpClient();