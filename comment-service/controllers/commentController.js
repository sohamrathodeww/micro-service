const Comment = require('../models/Comment');
const httpClient = require('../services/httpClient');

class CommentController {
  // Get comments for a post
  async getPostComments(req, res) {
    try {
      const { postId } = req.params;
      const { limit = 20, page = 1, include_replies = 'true' } = req.query;
      const offset = (page - 1) * limit;

      const whereCondition = {
        post_id: postId,
        is_approved: true,
        is_deleted: false
      };

      // If not including replies, only get top-level comments
      if (include_replies === 'false') {
        whereCondition.parent_id = null;
      }

      const { count, rows: comments } = await Comment.findAndCountAll({
        where: whereCondition,
        order: [['created_at', 'ASC']],
        limit: parseInt(limit),
        offset: offset,
        include: include_replies === 'true' ? [
          {
            model: Comment,
            as: 'replies',
            where: { is_approved: true, is_deleted: false },
            required: false,
            separate: true,
            order: [['created_at', 'ASC']]
          }
        ] : []
      });

      // Get author information for each comment
      const commentsWithAuthors = await Promise.all(
        comments.map(async (comment) => {
          const authorData = await httpClient.getUser(comment.user_id);
          
          const commentWithAuthor = {
            ...comment.toJSON(),
            author: authorData.user || { 
              id: comment.user_id,
              full_name: 'Unknown Author',
              username: 'unknown'
            }
          };

          // If there are replies, get authors for them too
          if (commentWithAuthor.replies && commentWithAuthor.replies.length > 0) {
            commentWithAuthor.replies = await Promise.all(
              commentWithAuthor.replies.map(async (reply) => {
                const replyAuthorData = await httpClient.getUser(reply.user_id);
                return {
                  ...reply,
                  author: replyAuthorData.user || {
                    id: reply.user_id,
                    full_name: 'Unknown Author',
                    username: 'unknown'
                  }
                };
              })
            );
          }

          return commentWithAuthor;
        })
      );

      res.json({
        success: true,
        data: {
          comments: commentsWithAuthors,
          total: count,
          pagination: {
            current_page: parseInt(page),
            total_pages: Math.ceil(count / limit),
            per_page: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Get post comments error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch comments'
      });
    }
  }

  // Get comments by user
  async getUserComments(req, res) {
    try {
      const { userId } = req.params;
      const { limit = 20, page = 1 } = req.query;
      const offset = (page - 1) * limit;

      const { count, rows: comments } = await Comment.findAndCountAll({
        where: {
          user_id: userId,
          is_approved: true,
          is_deleted: false
        },
        order: [['created_at', 'DESC']],
        limit: parseInt(limit),
        offset: offset
      });

      res.json({
        success: true,
        data: {
          comments,
          total: count,
          pagination: {
            current_page: parseInt(page),
            total_pages: Math.ceil(count / limit),
            per_page: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Get user comments error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user comments'
      });
    }
  }

  // Create new comment
  async createComment(req, res) {
    try {
      const {
        post_id,
        user_id,
        parent_id,
        content
      } = req.body;

      // Validation
      if (!post_id || !user_id || !content) {
        return res.status(400).json({
          success: false,
          message: 'Post ID, User ID, and content are required'
        });
      }

      // Verify post exists (optional - depends on your requirements)
      // const postData = await httpClient.getPost(post_id);
      // if (!postData.post) {
      //   return res.status(400).json({
      //     success: false,
      //     message: 'Post not found'
      //   });
      // }

      // If parent_id is provided, verify parent comment exists
      if (parent_id) {
        const parentComment = await Comment.findOne({
          where: { 
            id: parent_id, 
            post_id: post_id,
            is_deleted: false 
          }
        });

        if (!parentComment) {
          return res.status(400).json({
            success: false,
            message: 'Parent comment not found'
          });
        }
      }

      const comment = await Comment.create({
        post_id,
        user_id,
        parent_id: parent_id || null,
        content,
        is_approved: true // Auto-approve for now
      });

      // Get author information
      const authorData = await httpClient.getUser(user_id);
      const commentWithAuthor = {
        ...comment.toJSON(),
        author: authorData.user || {
          id: user_id,
          full_name: 'Unknown Author',
          username: 'unknown'
        }
      };

      res.status(201).json({
        success: true,
        message: 'Comment created successfully',
        data: { comment: commentWithAuthor }
      });
    } catch (error) {
      console.error('Create comment error:', error);
      
      if (error.name === 'SequelizeValidationError') {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.errors.map(e => e.message)
        });
      }
      
      res.status(500).json({
        success: false,
        message: 'Failed to create comment'
      });
    }
  }

  // Update comment
  async updateComment(req, res) {
    try {
      const { id } = req.params;
      const { content } = req.body;

      if (!content) {
        return res.status(400).json({
          success: false,
          message: 'Content is required'
        });
      }

      const comment = await Comment.findOne({
        where: { id, is_deleted: false }
      });
      
      if (!comment) {
        return res.status(404).json({
          success: false,
          message: 'Comment not found'
        });
      }

      await comment.update({ content });

      // Get author information
      const authorData = await httpClient.getUser(comment.user_id);
      const commentWithAuthor = {
        ...comment.toJSON(),
        author: authorData.user || {
          id: comment.user_id,
          full_name: 'Unknown Author',
          username: 'unknown'
        }
      };

      res.json({
        success: true,
        message: 'Comment updated successfully',
        data: { comment: commentWithAuthor }
      });
    } catch (error) {
      console.error('Update comment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update comment'
      });
    }
  }

  // Delete comment (soft delete)
  async deleteComment(req, res) {
    try {
      const { id } = req.params;

      const comment = await Comment.findOne({
        where: { id, is_deleted: false }
      });
      
      if (!comment) {
        return res.status(404).json({
          success: false,
          message: 'Comment not found'
        });
      }

      await comment.update({ is_deleted: true });

      res.json({
        success: true,
        message: 'Comment deleted successfully'
      });
    } catch (error) {
      console.error('Delete comment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete comment'
      });
    }
  }

  // Get comment by ID
  async getCommentById(req, res) {
    try {
      const { id } = req.params;

      const comment = await Comment.findOne({
        where: { id, is_deleted: false, is_approved: true },
        include: [
          {
            model: Comment,
            as: 'replies',
            where: { is_approved: true, is_deleted: false },
            required: false,
            order: [['created_at', 'ASC']]
          }
        ]
      });

      if (!comment) {
        return res.status(404).json({
          success: false,
          message: 'Comment not found'
        });
      }

      // Get author information
      const authorData = await httpClient.getUser(comment.user_id);
      const commentWithAuthor = {
        ...comment.toJSON(),
        author: authorData.user || {
          id: comment.user_id,
          full_name: 'Unknown Author',
          username: 'unknown'
        }
      };

      // Get authors for replies
      if (commentWithAuthor.replies && commentWithAuthor.replies.length > 0) {
        commentWithAuthor.replies = await Promise.all(
          commentWithAuthor.replies.map(async (reply) => {
            const replyAuthorData = await httpClient.getUser(reply.user_id);
            return {
              ...reply,
              author: replyAuthorData.user || {
                id: reply.user_id,
                full_name: 'Unknown Author',
                username: 'unknown'
              }
            };
          })
        );
      }

      res.json({
        success: true,
        data: { comment: commentWithAuthor }
      });
    } catch (error) {
      console.error('Get comment by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch comment'
      });
    }
  }
}

module.exports = new CommentController();