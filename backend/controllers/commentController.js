const Comment = require('../models/Comment');
const Post = require('../models/Post');
const User = require('../models/User');
const CommentLike = require('../models/CommentLike');

// POST /api/posts/:postId/comments
const addComment = async (req, res) => {
  try {
    const post = await Post.findByPk(req.params.postId);
    if (!post) return res.status(404).json({ message: 'Post not found.' });

    const { content } = req.body;
    if (!content || content.trim() === '') {
      return res.status(400).json({ message: 'Comment cannot be empty.' });
    }

    const comment = await Comment.create({
      content,
      authorId: req.user.id,
      postId: req.params.postId,
    });

    const fullComment = await Comment.findByPk(comment.id, {
      include: [
        { model: User, as: 'author', attributes: ['id', 'username', 'avatar'] },
        { model: CommentLike, as: 'likes' }
      ],
    });

    res.status(201).json({ message: 'Comment added!', comment: fullComment });
  } catch (err) {
    console.error('AddComment error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// DELETE /api/comments/:id
const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) return res.status(404).json({ message: 'Comment not found.' });
    if (comment.authorId !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to delete this comment.' });
    }
    await comment.destroy();
    res.status(200).json({ message: 'Comment deleted.' });
  } catch (err) {
    console.error('DeleteComment error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// POST /api/comments/:id/like
const likeComment = async (req, res) => {
  try {
    const { id } = req.params;
    const comment = await Comment.findByPk(id);
    if (!comment) return res.status(404).json({ message: 'Comment not found.' });

    const [commentLike, created] = await CommentLike.findOrCreate({
      where: { commentId: id },
      defaults: { count: 0 }
    });
    commentLike.count += 1;
    await commentLike.save();
    res.status(200).json({ message: 'Comment liked!', count: commentLike.count });
  } catch (err) {
    console.error('LikeComment error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { addComment, deleteComment, likeComment };
