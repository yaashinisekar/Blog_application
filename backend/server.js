require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');

// Models
const User = require('./models/User');
const Post = require('./models/Post');
const Comment = require('./models/Comment');
const Reaction = require('./models/Reaction');
const CommentLike = require('./models/CommentLike');

// Associations
User.hasMany(Post, { foreignKey: 'authorId', as: 'posts' });
Post.belongsTo(User, { foreignKey: 'authorId', as: 'author' });

User.hasMany(Comment, { foreignKey: 'authorId', as: 'comments' });
Comment.belongsTo(User, { foreignKey: 'authorId', as: 'author' });

Post.hasMany(Comment, { foreignKey: 'postId', as: 'comments', onDelete: 'CASCADE' });
Comment.belongsTo(Post, { foreignKey: 'postId', as: 'post' });

Post.hasMany(Reaction, { foreignKey: 'postId', as: 'reactions', onDelete: 'CASCADE' });
Reaction.belongsTo(Post, { foreignKey: 'postId', as: 'post' });

Comment.hasOne(CommentLike, { foreignKey: 'commentId', as: 'likes', onDelete: 'CASCADE' });
CommentLike.belongsTo(Comment, { foreignKey: 'commentId', as: 'comment' });

// Routes
const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');
const commentRoutes = require('./routes/commentRoutes');

const app = express();

// Middleware
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Blog API is running!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error.' });
});

const seedDatabase = async () => {
  try {
    console.log('🌱 Seeding database with default authors and posts...');
    const SEED_DATA = [
      {
        title: "The Power of Slow Mornings",
        excerpt: "Why slowing down before 9am sets the tone for everything.",
        content: `Slowing down before 9:00 AM isn't a luxury; it is a profound declaration of self-ownership. In a culture obsessed with optimization and rapid turnarounds, we are encouraged to hit the ground running, checked in and hyper-reactive from the second we wake up. But this persistent urgency fragments our attention and elevates our cortisol before the day has even properly begun.\n\nBy carving out space for reflection, slow reading, or simply enjoying a warm cup of coffee without a screen, we reset our nervous systems. We establish a peaceful baseline that allows us to react to the day's demands with poise, creativity, and deliberation, rather than frazzled instinct. Try it tomorrow: wake up thirty minutes earlier, leave your phone off, and experience the quiet power of a slow morning.`,
        tag: "LIFESTYLE",
        author: "Olivia Hart",
        email: "olivia@inkwell.com",
        date: "2026-05-08",
        coverImage: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=600&q=80"
      },
      {
        title: "10 Hidden Gems You Must Visit",
        excerpt: "Off-the-beaten-path destinations worth adding to your list.",
        content: `Travel has become increasingly standardized, defined by crowded tourist hubs and checklist itineraries. But the true magic of journeying lies in the unexpected, silent corners of the world where local traditions endure unchanged.\n\nFrom the misty, cobblestone alleyways of obscure medieval villages in the French Alps to the forgotten, pristine beaches of Southern Thailand, this essay charts ten hidden gems that remain remarkably untouched. These destinations invite us to slow down, step off the worn path, and cultivate a posture of curiosity, showing that the best memories are often found where the crowds aren't looking.`,
        tag: "TRAVEL",
        author: "Liam Carter",
        email: "liam@inkwell.com",
        date: "2026-05-06",
        coverImage: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=600&q=80"
      },
      {
        title: "How to Stay Focused in a Distracted World",
        excerpt: "Practical tips to improve focus and get more done.",
        content: `In the modern attention economy, focus is a superpower. Every app we open, every notification that flashes across our screens is a highly optimized bid to hijack our attention.\n\nTo build deep focus, we must construct strong digital boundaries. This means silencing notifications, setting designated check-in times for communication, and building focus blocks where single-tasking is fiercely protected. By training our minds like muscles and minimizing cognitive drag, we can reclaim our time and execute meaningful work with absolute clarity.`,
        tag: "PRODUCTIVITY",
        author: "Olivia Hart",
        email: "olivia@inkwell.com",
        date: "2026-05-04",
        coverImage: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&q=80"
      },
      {
        title: "Becoming the Best Version of You",
        excerpt: "Small steps every day lead to big changes over time.",
        content: `Personal growth is rarely the result of dramatic, overnight shifts. Instead, it is the compounding effect of tiny, daily practices. Writing one page, walking ten minutes, reading five pages, or practicing mindfulness for a few moments are all deposits into our future self.\n\nWhen we focus on identity-based habits—focusing on *who* we wish to become rather than just the immediate outcomes—we create sustainable change that sticks. Embrace the slow grind, honor the daily steps, and trust that incremental progress yields monumental transformation.`,
        tag: "PERSONAL GROWTH",
        author: "Emma Lawson",
        email: "emma@inkwell.com",
        date: "2026-05-02",
        coverImage: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600&q=80"
      },
      {
        title: "What Literature Teaches Us About Grief",
        excerpt: "Novels have always known what therapy is still learning.",
        content: `Science can categorize the stages of grief, but literature captures its texture. From Joan Didion's sharp observations in "The Year of Magical Thinking" to the crushing weight of loss depicted in timeless classics, authors have long provided a mirror for our most unspeakable sorrows.\n\nReading about grief reminds us that mourning is not a pathology to be cured, but a deep, inescapable human experience to be navigated. In the quiet pages of a book, we find solace in shared vulnerability, learning that while grief changes us forever, it also deepens our connection to the living.`,
        tag: "CULTURE",
        author: "James Osei",
        email: "james@inkwell.com",
        date: "2026-04-30",
        coverImage: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=600&q=80"
      },
      {
        title: "The Quiet Revolution of Slow Travel",
        excerpt: "Staying longer, spending less, understanding more.",
        content: `Fast travel is about ticking boxes; slow travel is about building relationships. When we stay in one place long enough to discover the local bakery, understand the transit patterns, and make small talk with neighbors, we transition from consumers to participants.\n\nSlow travel challenges the tourism industry's emphasis on speed and volume, advocating instead for sustainable, rich experiences that respect local communities and leave us deeply changed. Pack lighter, stay longer, and let the destination announce itself to you slowly.`,
        tag: "TRAVEL",
        author: "Liam Carter",
        email: "liam@inkwell.com",
        date: "2026-04-28",
        coverImage: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=600&q=80"
      },
      {
        title: "Building a Second Brain in 2026",
        excerpt: "Note-taking systems that actually stick.",
        content: `Our minds are designed to have ideas, not to hold them. In an era of infinite inputs, relying on memory alone is a recipe for anxiety and forgotten insights.\n\nBuilding a second brain is the practice of digital curation: externalizing our notes, thoughts, and discoveries into an organized, searchable vault. By setting up simple, actionable systems like PARA (Projects, Areas, Resources, Archives), we offload cognitive cargo, leaving our brains free to synthesize, create, and imagine.`,
        tag: "TECHNOLOGY",
        author: "Priya Nair",
        email: "priya@inkwell.com",
        date: "2026-04-25",
        coverImage: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&q=80"
      },
      {
        title: "On Writing Every Day",
        excerpt: "Not for an audience. Just for the practice of it.",
        content: `Writing daily is not about producing masterpieces; it is about showing up to the page. It is a discipline of observation, a daily habit of clarifying our internal landscape before the noise of the world takes over.\n\nWhether you write ten words or a thousand, the act of putting pen to paper or fingers to keys acts as a mirror. Write without censorship, write without expectation, and write for yourself. Over time, this daily practice becomes a sanctuary of quiet reflection.`,
        tag: "FICTION",
        author: "Emma Lawson",
        email: "emma@inkwell.com",
        date: "2026-04-22",
        coverImage: "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=600&q=80"
      }
    ];

    for (const data of SEED_DATA) {
      // Find or create User
      const [user] = await User.findOrCreate({
        where: { email: data.email },
        defaults: {
          username: data.author,
          password: 'password123',
          bio: `${data.author} is a regular contributor to Inkwell, exploring themes of literature, culture, and slow living.`
        }
      });

      // Find or create Post
      const [post, created] = await Post.findOrCreate({
        where: { title: data.title },
        defaults: {
          content: data.content,
          excerpt: data.excerpt,
          coverImage: data.coverImage,
          tags: [data.tag],
          authorId: user.id,
          createdAt: new Date(data.date)
        }
      });

      if (created) {
        console.log(`✅ Created seed post: "${post.title}" by ${user.username}`);
      } else if (post.coverImage !== data.coverImage) {
        post.coverImage = data.coverImage;
        await post.save();
        console.log(`🔄 Updated cover image for post: "${post.title}"`);
      }
    }
    console.log('🌱 Seeding finished successfully!');
  } catch (err) {
    console.error('❌ Error during seeding:', err.message);
  }
};

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ MySQL connected successfully.');
    // sync({ force: false }) creates tables if they don't exist
    await sequelize.sync({ force: false });
    console.log('✅ Database synchronized.');
    
    // Seed standard posts so they are navigatable database content
    await seedDatabase();

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Unable to connect to the database:', err.message);
    process.exit(1);
  }
};

startServer();
