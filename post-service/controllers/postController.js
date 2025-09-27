const Post = require('../models/Post');
const httpClient = require('../services/httpClient');

class PostController {
  // Get all posts with pagination
  async getAllPosts(req, res) {
    try {
      const { 
        status = 'published', 
        limit = 10, 
        page = 1, 
        search,
        featured,
        user_id 
      } = req.query;
      
      const offset = (page - 1) * limit;
      
      // Build where conditions
      const whereConditions = { status };
      
      if (search) {
        whereConditions[Post.sequelize.Sequelize.Op.or] = [
          { title: { [Post.sequelize.Sequelize.Op.like]: `%${search}%` } },
          { content: { [Post.sequelize.Sequelize.Op.like]: `%${search}%` } }
        ];
      }
      
      if (featured !== undefined) {
        whereConditions.is_featured = featured === 'true';
      }
      
      if (user_id) {
        whereConditions.user_id = user_id;
      }

      const { count, rows: posts } = await Post.findAndCountAll({
        where: whereConditions,
        order: [['published_at', 'DESC'], ['created_at', 'DESC']],
        limit: parseInt(limit),
        offset: offset
      });

      // Get author information for each post
      const postsWithAuthors = await Promise.all(
        posts.map(async (post) => {
          const authorData = await httpClient.getUser(post.user_id);
          return {
            ...post.toJSON(),
            author: authorData.user || { 
              id: post.user_id,
              full_name: 'Unknown Author',
              username: 'unknown'
            }
          };
        })
      );

      res.json({
        success: true,
        data: {
          posts: postsWithAuthors,
          pagination: {
            current_page: parseInt(page),
            total_pages: Math.ceil(count / limit),
            total_posts: count,
            per_page: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Get all posts error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch posts'
      });
    }
  }

  // Get post by ID with comments
  async getPostById(req, res) {
    try {
      const { id } = req.params;

      const post = await Post.findByPk(id);
      
      if (!post) {
        return res.status(404).json({
          success: false,
          message: 'Post not found'
        });
      }

      // Increment view count
      await post.increment('view_count');

      // Get author and comments
      const [authorData, commentsData] = await Promise.all([
        httpClient.getUser(post.user_id),
        httpClient.getPostComments(id)
      ]);

      res.json({
        success: true,
        data: {
          post: {
            ...post.toJSON(),
            author: authorData.user || { 
              id: post.user_id,
              full_name: 'Unknown Author',
              username: 'unknown'
            }
          },
          comments: commentsData.comments || []
        }
      });
    } catch (error) {
      console.error('Get post by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch post'
      });
    }
  }

  // Get posts by user ID
  async getPostsByUser(req, res) {
    try {
      const { userId } = req.params;
      const { status = 'published', limit = 10, page = 1 } = req.query;
      const offset = (page - 1) * limit;

      const { count, rows: posts } = await Post.findAndCountAll({
        where: { 
          user_id: userId,
          status: status
        },
        order: [['created_at', 'DESC']],
        limit: parseInt(limit),
        offset: offset
      });

      res.json({
        success: true,
        data: {
          posts,
          total: count,
          pagination: {
            current_page: parseInt(page),
            total_pages: Math.ceil(count / limit),
            per_page: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Get posts by user error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user posts'
      });
    }
  }

  // Create new post
  async createPost(req, res) {
    try {
      const {
        user_id,
        title,
        content,
        excerpt,
        tags,
        status = 'draft',
        featured_image,
        is_featured = false
      } = req.body;

      // Validation
      if (!user_id || !title || !content) {
        return res.status(400).json({
          success: false,
          message: 'User ID, title, and content are required'
        });
      }

      // Generate slug from title if not provided
      let slug = title.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      // Ensure slug is unique
      let baseSlug = slug;
      let counter = 1;
      let existingPost = await Post.findOne({ where: { slug } });
      
      while (existingPost) {
        slug = `${baseSlug}-${counter}`;
        existingPost = await Post.findOne({ where: { slug } });
        counter++;
      }

      const published_at = status === 'published' ? new Date() : null;

      const post = await Post.create({
        user_id,
        title,
        slug,
        content,
        excerpt,
        featured_image,
        status,
        tags: Array.isArray(tags) ? tags : [],
        is_featured,
        published_at
      });

      res.status(201).json({
        success: true,
        message: 'Post created successfully',
        data: { post }
      });
    } catch (error) {
      console.error('Create post error:', error);
      
      if (error.name === 'SequelizeValidationError') {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.errors.map(e => e.message)
        });
      }
      
      res.status(500).json({
        success: false,
        message: 'Failed to create post'
      });
    }
  }

  // Update post
  async updatePost(req, res) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const post = await Post.findByPk(id);
      
      if (!post) {
        return res.status(404).json({
          success: false,
          message: 'Post not found'
        });
      }

      // If publishing for the first time, set published_at
      if (updateData.status === 'published' && !post.published_at) {
        updateData.published_at = new Date();
      }

      // If title is updated, update slug too
      if (updateData.title && updateData.title !== post.title) {
        let newSlug = updateData.title.toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

        // Ensure new slug is unique
        let baseSlug = newSlug;
        let counter = 1;
        let existingPost = await Post.findOne({ 
          where: { 
            slug: newSlug,
            id: { [Post.sequelize.Sequelize.Op.ne]: id }
          } 
        });
        
        while (existingPost) {
          newSlug = `${baseSlug}-${counter}`;
          existingPost = await Post.findOne({ 
            where: { 
              slug: newSlug,
              id: { [Post.sequelize.Sequelize.Op.ne]: id }
            } 
          });
          counter++;
        }
        
        updateData.slug = newSlug;
      }

      await post.update(updateData);

      res.json({
        success: true,
        message: 'Post updated successfully',
        data: { post }
      });
    } catch (error) {
      console.error('Update post error:', error);
      
      if (error.name === 'SequelizeValidationError') {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.errors.map(e => e.message)
        });
      }
      
      res.status(500).json({
        success: false,
        message: 'Failed to update post'
      });
    }
  }

  // Delete post
  async deletePost(req, res) {
    try {
      const { id } = req.params;

      const post = await Post.findByPk(id);
      
      if (!post) {
        return res.status(404).json({
          success: false,
          message: 'Post not found'
        });
      }

      await post.destroy();

      res.json({
        success: true,
        message: 'Post deleted successfully'
      });
    } catch (error) {
      console.error('Delete post error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete post'
      });
    }
  }

  // Get featured posts
  async getFeaturedPosts(req, res) {
    try {
      const { limit = 5 } = req.query;

      const posts = await Post.findAll({
        where: { 
          status: 'published',
          is_featured: true
        },
        order: [['published_at', 'DESC']],
        limit: parseInt(limit)
      });

      // Get author information for each post
      const postsWithAuthors = await Promise.all(
        posts.map(async (post) => {
          const authorData = await httpClient.getUser(post.user_id);
          return {
            ...post.toJSON(),
            author: authorData.user || { 
              id: post.user_id,
              full_name: 'Unknown Author',
              username: 'unknown'
            }
          };
        })
      );

      res.json({
        success: true,
        data: {
          posts: postsWithAuthors
        }
      });
    } catch (error) {
      console.error('Get featured posts error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch featured posts'
      });
    }
  }
}

module.exports = new PostController();