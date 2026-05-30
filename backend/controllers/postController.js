const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Reaction = require('../models/Reaction');
const CommentLike = require('../models/CommentLike');
const { Op } = require('sequelize');

// GET /api/posts
const getAllPosts = async (req, res) => {
  try {
    const posts = await Post.findAll({
      include: [{ model: User, as: 'author', attributes: ['id', 'username', 'avatar'] }],
      order: [['createdAt', 'DESC']],
    });
    res.status(200).json({ posts });
  } catch (err) {
    console.error('GetAllPosts error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// GET /api/posts/search
const searchPosts = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.status(200).json({ posts: [] });
    }
    const posts = await Post.findAll({
      where: {
        [Op.or]: [
          { title: { [Op.like]: `%${q}%` } },
          { content: { [Op.like]: `%${q}%` } }
        ]
      },
      include: [{ model: User, as: 'author', attributes: ['id', 'username', 'avatar'] }],
      limit: 10,
      order: [['createdAt', 'DESC']]
    });
    res.status(200).json({ posts });
  } catch (err) {
    console.error('SearchPosts error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// GET /api/posts/writers
const getWriters = async (req, res) => {
  try {
    const writers = await User.findAll({
      attributes: ['id', 'username', 'avatar', 'bio'],
      include: [{
        model: Post,
        as: 'posts',
        attributes: ['id']
      }]
    });
    const writersWithCount = writers
      .map(w => {
        const json = w.toJSON();
        const postCount = json.posts ? json.posts.length : 0;
        delete json.posts;
        return { ...json, postCount };
      })
      .filter(w => w.postCount > 0);
    res.status(200).json({ writers: writersWithCount });
  } catch (err) {
    console.error('GetWriters error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// GET /api/posts/:id
const getPostById = async (req, res) => {
  try {
    const post = await Post.findByPk(req.params.id, {
      include: [
        { model: User, as: 'author', attributes: ['id', 'username', 'avatar', 'bio'] },
        { model: Reaction, as: 'reactions' },
        {
          model: Comment,
          as: 'comments',
          include: [
            { model: User, as: 'author', attributes: ['id', 'username', 'avatar'] },
            { model: CommentLike, as: 'likes' }
          ]
        },
      ],
      order: [[{ model: Comment, as: 'comments' }, 'createdAt', 'ASC']]
    });

    if (!post) return res.status(404).json({ message: 'Post not found.' });

    // Fetch related posts (up to 3) based on highest tag intersection
    const currentTags = post.tags || [];
    const allPosts = await Post.findAll({
      where: { id: { [Op.ne]: post.id } },
      attributes: ['id', 'title', 'excerpt', 'coverImage', 'tags', 'read_time', 'createdAt', 'authorId'],
      include: [{ model: User, as: 'author', attributes: ['id', 'username', 'avatar'] }]
    });

    const relatedPosts = allPosts.map(p => {
      const pTags = p.tags || [];
      const intersection = pTags.filter(t => currentTags.includes(t)).length;
      return { post: p, intersection };
    })
    .sort((a, b) => {
      if (b.intersection !== a.intersection) {
        return b.intersection - a.intersection;
      }
      return new Date(b.post.createdAt) - new Date(a.post.createdAt);
    })
    .slice(0, 3)
    .map(x => x.post);

    // Get total post count for author bio card
    const authorPostCount = await Post.count({ where: { authorId: post.authorId } });

    res.status(200).json({
      post,
      relatedPosts,
      authorPostCount
    });
  } catch (err) {
    console.error('GetPostById error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// POST /api/posts/:id/react
const reactToPost = async (req, res) => {
  try {
    const { id } = req.params;
    const { reactionType } = req.body;
    if (!reactionType) {
      return res.status(400).json({ message: 'Reaction type is required.' });
    }
    const post = await Post.findByPk(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }
    // Find or create reaction record
    const [reaction, created] = await Reaction.findOrCreate({
      where: { postId: id, reactionType },
      defaults: { count: 0 }
    });
    reaction.count += 1;
    await reaction.save();
    res.status(200).json({ message: 'Reaction added!', reaction });
  } catch (err) {
    console.error('ReactToPost error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// POST /api/posts
const createPost = async (req, res) => {
  try {
    const { title, content, excerpt, coverImage, tags } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required.' });
    }
    const post = await Post.create({
      title,
      content,
      excerpt: excerpt || content.substring(0, 200),
      coverImage,
      tags,
      authorId: req.user.id,
    });
    const fullPost = await Post.findByPk(post.id, {
      include: [{ model: User, as: 'author', attributes: ['id', 'username', 'avatar'] }],
    });
    res.status(201).json({ message: 'Post created!', post: fullPost });
  } catch (err) {
    console.error('CreatePost error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// PUT /api/posts/:id
const updatePost = async (req, res) => {
  try {
    const post = await Post.findByPk(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    if (post.authorId !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to edit this post.' });
    }
    const { title, content, excerpt, coverImage, tags } = req.body;
    await post.update({ title, content, excerpt, coverImage, tags });
    const updatedPost = await Post.findByPk(post.id, {
      include: [{ model: User, as: 'author', attributes: ['id', 'username', 'avatar'] }],
    });
    res.status(200).json({ message: 'Post updated!', post: updatedPost });
  } catch (err) {
    console.error('UpdatePost error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// DELETE /api/posts/:id
const deletePost = async (req, res) => {
  try {
    const post = await Post.findByPk(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    if (post.authorId !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to delete this post.' });
    }
    await post.destroy();
    res.status(200).json({ message: 'Post deleted successfully.' });
  } catch (err) {
    console.error('DeletePost error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = {
  getAllPosts,
  searchPosts,
  getWriters,
  getPostById,
  reactToPost,
  createPost,
  updatePost,
  deletePost
};
