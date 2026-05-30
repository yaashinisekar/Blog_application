const express = require('express');
const router = express.Router();
const {
  getAllPosts,
  searchPosts,
  getWriters,
  getPostById,
  reactToPost,
  createPost,
  updatePost,
  deletePost
} = require('../controllers/postController');
const { protect } = require('../middleware/authMiddleware');
const { addComment } = require('../controllers/commentController');

router.get('/', getAllPosts);
router.get('/search', searchPosts);
router.get('/writers', getWriters);
router.get('/:id', getPostById);
router.post('/:id/react', reactToPost);
router.post('/', protect, createPost);
router.put('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);

// Nested comments route
router.post('/:postId/comments', protect, addComment);

module.exports = router;
