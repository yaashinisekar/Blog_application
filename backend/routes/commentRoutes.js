const express = require('express');
const router = express.Router();
const { deleteComment, likeComment } = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

router.delete('/:id', protect, deleteComment);
router.post('/:id/like', likeComment);

module.exports = router;
