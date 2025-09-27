const express = require('express');
const postController = require('../controllers/postController');

const router = express.Router();

// Public routes
router.get('/', postController.getAllPosts);
router.get('/featured', postController.getFeaturedPosts);
router.get('/user/:userId', postController.getPostsByUser);
router.get('/:id', postController.getPostById);

// CRUD routes
router.post('/', postController.createPost);
router.put('/:id', postController.updatePost);
router.delete('/:id', postController.deletePost);

module.exports = router;