const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Post = sequelize.define('Post', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: { len: [3, 255] },
  },
  content: {
    type: DataTypes.TEXT('long'),
    allowNull: false,
  },
  excerpt: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  coverImage: {
    type: DataTypes.STRING(500),
    defaultValue: null,
  },
  tags: {
    type: DataTypes.STRING(500),
    defaultValue: null,
    get() {
      const raw = this.getDataValue('tags');
      return raw ? raw.split(',').map(t => t.trim()) : [];
    },
    set(val) {
      this.setDataValue('tags', Array.isArray(val) ? val.join(',') : val);
    },
  },
  authorId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  read_time: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    allowNull: false,
  },
}, {
  hooks: {
    beforeCreate: (post) => {
      const words = post.content ? post.content.trim().split(/\s+/).filter(w => w.length > 0).length : 0;
      post.read_time = Math.ceil(words / 200) || 1;
    },
    beforeUpdate: (post) => {
      if (post.changed('content')) {
        const words = post.content ? post.content.trim().split(/\s+/).filter(w => w.length > 0).length : 0;
        post.read_time = Math.ceil(words / 200) || 1;
      }
    },
  },
});

module.exports = Post;
