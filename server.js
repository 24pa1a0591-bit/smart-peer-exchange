require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const sessionRoutes = require('./routes/sessions');
const feedbackRoutes = require('./routes/feedback');
const messageRoutes = require('./routes/messages');

// Import models
const Message = require('./models/Message');
const User = require('./models/User');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// ===== Middleware =====
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// ===== API Routes =====
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/messages', messageRoutes);

// API health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'SkillSwap API is running',
    timestamp: new Date().toISOString()
  });
});

// Serve index.html for all non-API HTML page routes (SPA fallback)
app.get('/:page.html', (req, res) => {
  const filePath = path.join(__dirname, 'public', req.params.page + '.html');
  res.sendFile(filePath, (err) => {
    if (err) res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });
});

// ===== Socket.io Real-time Chat =====
const onlineUsers = new Map(); // userId -> socketId

io.on('connection', (socket) => {
  console.log('🔌 User connected:', socket.id);

  // User joins with their userId
  socket.on('user:online', async (userId) => {
    onlineUsers.set(userId, socket.id);
    socket.userId = userId;

    // Update user online status in DB
    try {
      await User.findByIdAndUpdate(userId, { isOnline: true });
    } catch (err) { /* ignore */ }

    // Broadcasting online status
    io.emit('user:status', { userId, isOnline: true });
    console.log(`✅ User ${userId} is online`);
  });

  // Handle new chat message
  socket.on('message:send', async (data) => {
    try {
      const { senderId, receiverId, text } = data;

      // Save message to database
      const message = new Message({
        sender: senderId,
        receiver: receiverId,
        text
      });
      await message.save();

      const msgData = {
        id: message._id,
        text: message.text,
        senderId,
        receiverId,
        time: new Date().toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
        createdAt: message.createdAt
      };

      // Send to receiver if online
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('message:receive', msgData);
      }

      // Confirm to sender
      socket.emit('message:sent', msgData);
    } catch (err) {
      console.error('Message send error:', err);
      socket.emit('message:error', { message: 'Failed to send message' });
    }
  });

  // Handle typing indicator
  socket.on('typing:start', (data) => {
    const receiverSocketId = onlineUsers.get(data.receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('typing:show', { userId: data.senderId });
    }
  });

  socket.on('typing:stop', (data) => {
    const receiverSocketId = onlineUsers.get(data.receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('typing:hide', { userId: data.senderId });
    }
  });

  // Handle disconnect
  socket.on('disconnect', async () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);

      try {
        await User.findByIdAndUpdate(socket.userId, { isOnline: false });
      } catch (err) { /* ignore */ }

      io.emit('user:status', { userId: socket.userId, isOnline: false });
      console.log(`❌ User ${socket.userId} disconnected`);
    }
  });
});

// ===== Connect to MongoDB and Start Server =====
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/skillswap';

async function startServer() {
  let dbUri = MONGODB_URI;

  // Try connecting to configured MongoDB, fallback to in-memory
  try {
    await mongoose.connect(dbUri, { serverSelectionTimeoutMS: 3000 });
    console.log('✅ Connected to MongoDB at', dbUri);
  } catch (err) {
    console.log('⚠️  Local MongoDB not available, starting in-memory database...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      dbUri = mongod.getUri();
      await mongoose.connect(dbUri);
      console.log('✅ Connected to in-memory MongoDB');
      console.log('   ℹ️  Data will be lost when server stops. Install MongoDB for persistence.');

      // Auto-seed the in-memory database
      console.log('🌱 Auto-seeding database with sample data...');
      await seedDatabase();
    } catch (memErr) {
      console.error('❌ Failed to start in-memory MongoDB:', memErr.message);
      console.log('\n💡 To fix this, either:');
      console.log('   1. Install MongoDB locally: https://www.mongodb.com/docs/manual/installation/');
      console.log('   2. Use MongoDB Atlas (free): https://www.mongodb.com/atlas');
      console.log('   3. Update MONGODB_URI in .env with your connection string');
      process.exit(1);
    }
  }

  server.listen(PORT, () => {
    console.log(`🚀 SkillSwap server running on http://localhost:${PORT}`);
    console.log(`📡 API available at http://localhost:${PORT}/api`);
  });
}

// Seed function for in-memory DB
async function seedDatabase() {
  const User = require('./models/User');
  const Session = require('./models/Session');
  const Message = require('./models/Message');
  const Feedback = require('./models/Feedback');

  const users = await User.create([
    {
      name: 'Arjun Sharma', email: 'arjun@nit.edu', password: 'password123',
      college: 'NIT Trichy', year: '3rd Year',
      bio: 'Passionate computer science student with a love for AI and web technologies.',
      skillsToTeach: ['Python', 'Machine Learning', 'Data Structures', 'Web Development', 'Git & GitHub'],
      skillsToLearn: ['UI/UX Design', 'React Native', 'Cloud Computing', 'Blockchain'],
      points: 1250, credits: 85, sessionsCompleted: 24, rating: 4.9, totalRatings: 18,
      badges: ['🥇 Top Mentor', '🔥 10-Session Streak', '⭐ 5-Star Rating', '🎯 Quick Learner', '🤝 Community Helper', '📈 Rising Star']
    },
    {
      name: 'Priya Singh', email: 'priya@nit.edu', password: 'password123',
      college: 'NIT Warangal', year: '3rd Year',
      bio: 'UI/UX designer passionate about creating beautiful interfaces.',
      skillsToTeach: ['Figma', 'UI Design', 'Prototyping', 'UX Research'],
      skillsToLearn: ['Python', 'Machine Learning', 'Data Science'],
      points: 2180, credits: 120, sessionsCompleted: 32, rating: 4.8, totalRatings: 25,
      badges: ['🥇 Top Mentor', '⭐ 5-Star Rating', '🎨 Design Guru']
    },
    {
      name: 'Rahul Kumar', email: 'rahul@iit.edu', password: 'password123',
      college: 'IIT Bombay', year: '4th Year',
      bio: 'Cloud computing enthusiast. AWS certified.',
      skillsToTeach: ['AWS', 'Docker', 'Kubernetes', 'DevOps'],
      skillsToLearn: ['Machine Learning', 'Data Structures', 'System Design'],
      points: 2450, credits: 150, sessionsCompleted: 45, rating: 4.9, totalRatings: 35,
      badges: ['🥇 Top Mentor', '🔥 10-Session Streak', '☁️ Cloud Expert']
    },
    {
      name: 'Neha Kapoor', email: 'neha@bits.edu', password: 'password123',
      college: 'BITS Pilani', year: '2nd Year',
      bio: 'Web developer learning ML.',
      skillsToTeach: ['JavaScript', 'React', 'Node.js'],
      skillsToLearn: ['Machine Learning', 'Python', 'Data Structures'],
      points: 1920, credits: 95, sessionsCompleted: 18, rating: 4.7, totalRatings: 12,
      badges: ['🎯 Quick Learner', '💻 Code Ninja']
    },
    {
      name: 'Amit Joshi', email: 'amit@vit.edu', password: 'password123',
      college: 'VIT Vellore', year: '3rd Year',
      bio: 'Blockchain developer and Web3 enthusiast.',
      skillsToTeach: ['Solidity', 'Web3', 'Smart Contracts'],
      skillsToLearn: ['React', 'Cloud Computing', 'Python'],
      points: 1100, credits: 60, sessionsCompleted: 22, rating: 4.6, totalRatings: 15,
      badges: ['🔗 Blockchain Pioneer', '🤝 Community Helper']
    },
    {
      name: 'Sneha Desai', email: 'sneha@iiit.edu', password: 'password123',
      college: 'IIIT Hyderabad', year: '4th Year',
      bio: 'Mobile app developer with React Native and Flutter expertise.',
      skillsToTeach: ['React Native', 'Flutter', 'Mobile Dev'],
      skillsToLearn: ['Backend Development', 'DevOps', 'ML'],
      points: 1800, credits: 110, sessionsCompleted: 28, rating: 4.8, totalRatings: 20,
      badges: ['📱 Mobile Expert', '⭐ 5-Star Rating']
    },
    {
      name: 'Vikram Patel', email: 'vikram@nit.edu', password: 'password123',
      college: 'NIT Surathkal', year: '2nd Year',
      bio: 'Data enthusiast learning Python.',
      skillsToTeach: ['SQL', 'Data Analysis', 'Excel'],
      skillsToLearn: ['Python', 'Data Structures', 'Machine Learning'],
      points: 850, credits: 40, sessionsCompleted: 12, rating: 4.5, totalRatings: 8,
      badges: ['📊 Data Wizard']
    }
  ]);

  // Create sessions
  await Session.create([
    { title: 'UI/UX Design Basics', mentor: users[1]._id, learner: users[0]._id, date: new Date('2026-03-29'), time: '3:00 PM', status: 'upcoming' },
    { title: 'AWS Fundamentals', mentor: users[2]._id, learner: users[0]._id, date: new Date('2026-03-31'), time: '11:00 AM', status: 'upcoming' },
    { title: 'React Native Workshop', mentor: users[5]._id, learner: users[0]._id, date: new Date('2026-04-02'), time: '4:00 PM', status: 'upcoming' },
    { title: 'Python ML Session', mentor: users[0]._id, learner: users[3]._id, date: new Date('2026-04-05'), time: '2:00 PM', status: 'upcoming' }
  ]);

  // Create messages
  await Message.create([
    { sender: users[1]._id, receiver: users[0]._id, text: "Hey Arjun! I saw you want to learn UI/UX Design. I'd love to help! 😊" },
    { sender: users[0]._id, receiver: users[1]._id, text: "Hi Priya! That's awesome. I've been wanting to get into Figma for a while now." },
    { sender: users[1]._id, receiver: users[0]._id, text: "Great! Let's start with the basics." },
    { sender: users[0]._id, receiver: users[1]._id, text: "Sounds perfect! Fair trade? 🤝" },
    { sender: users[1]._id, receiver: users[0]._id, text: "Absolutely! Let's start with Figma basics today." },
    { sender: users[0]._id, receiver: users[1]._id, text: "Let's do it! 🚀" },
    { sender: users[2]._id, receiver: users[0]._id, text: "I'll share the AWS resources with you!" },
    { sender: users[3]._id, receiver: users[0]._id, text: "Thanks for the ML tutorial!" }
  ]);

  // Create feedbacks
  await Feedback.create([
    { fromUser: users[2]._id, toUser: users[1]._id, sessionTitle: 'UI/UX Design', rating: 5, tags: ['Clear Explanation', 'Patient Teacher'], comment: 'Priya is an amazing mentor!', recommend: 'yes' },
    { fromUser: users[6]._id, toUser: users[1]._id, sessionTitle: 'Prototyping', rating: 4, tags: ['Great Resources'], comment: 'Great session on prototyping!', recommend: 'yes' }
  ]);

  console.log('✅ Database seeded with sample data');
  console.log('📧 Login: arjun@nit.edu / password123');
}

startServer();
