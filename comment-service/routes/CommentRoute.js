const express = require('express');
const commentController = require('../controllers/commentController');

const router = express.Router();

// Get routes
router.get('/post/:postId', commentController.getPostComments);
router.get('/user/:userId', commentController.getUserComments);
router.get('/:id', commentController.getCommentById);

// CRUD routes
router.post('/', commentController.createComment);
router.put('/:id', commentController.updateComment);
router.delete('/:id', commentController.deleteComment);

module.exports = router;