require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Session = require('./models/Session');
const Message = require('./models/Message');
const Feedback = require('./models/Feedback');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/skillswap';

const seedData = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Session.deleteMany({});
    await Message.deleteMany({});
    await Feedback.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create users (password will be hashed by the pre-save hook)
    const users = await User.create([
      {
        name: 'Arjun Sharma',
        email: 'arjun@nit.edu',
        password: 'password123',
        college: 'NIT Trichy',
        year: '3rd Year',
        bio: 'Passionate computer science student with a love for AI and web technologies. I enjoy teaching Python and ML concepts to beginners.',
        skillsToTeach: ['Python', 'Machine Learning', 'Data Structures', 'Web Development', 'Git & GitHub'],
        skillsToLearn: ['UI/UX Design', 'React Native', 'Cloud Computing', 'Blockchain'],
        points: 1250,
        credits: 85,
        sessionsCompleted: 24,
        rating: 4.9,
        totalRatings: 18,
        badges: ['🥇 Top Mentor', '🔥 10-Session Streak', '⭐ 5-Star Rating', '🎯 Quick Learner', '🤝 Community Helper', '📈 Rising Star']
      },
      {
        name: 'Priya Singh',
        email: 'priya@nit.edu',
        password: 'password123',
        college: 'NIT Warangal',
        year: '3rd Year',
        bio: 'UI/UX designer passionate about creating beautiful and functional interfaces. Love teaching Figma and design principles.',
        skillsToTeach: ['Figma', 'UI Design', 'Prototyping', 'UX Research'],
        skillsToLearn: ['Python', 'Machine Learning', 'Data Science'],
        points: 2180,
        credits: 120,
        sessionsCompleted: 32,
        rating: 4.8,
        totalRatings: 25,
        badges: ['🥇 Top Mentor', '⭐ 5-Star Rating', '🎨 Design Guru']
      },
      {
        name: 'Rahul Kumar',
        email: 'rahul@iit.edu',
        password: 'password123',
        college: 'IIT Bombay',
        year: '4th Year',
        bio: 'Cloud computing enthusiast. AWS certified. Love helping others navigate the world of DevOps and cloud infrastructure.',
        skillsToTeach: ['AWS', 'Docker', 'Kubernetes', 'DevOps'],
        skillsToLearn: ['Machine Learning', 'Data Structures', 'System Design'],
        points: 2450,
        credits: 150,
        sessionsCompleted: 45,
        rating: 4.9,
        totalRatings: 35,
        badges: ['🥇 Top Mentor', '🔥 10-Session Streak', '☁️ Cloud Expert']
      },
      {
        name: 'Neha Kapoor',
        email: 'neha@bits.edu',
        password: 'password123',
        college: 'BITS Pilani',
        year: '2nd Year',
        bio: 'Web developer learning ML. Experienced with React and Node.js. Looking for mentors in data science.',
        skillsToTeach: ['JavaScript', 'React', 'Node.js'],
        skillsToLearn: ['Machine Learning', 'Python', 'Data Structures'],
        points: 1920,
        credits: 95,
        sessionsCompleted: 18,
        rating: 4.7,
        totalRatings: 12,
        badges: ['🎯 Quick Learner', '💻 Code Ninja']
      },
      {
        name: 'Amit Joshi',
        email: 'amit@vit.edu',
        password: 'password123',
        college: 'VIT Vellore',
        year: '3rd Year',
        bio: 'Blockchain developer and Web3 enthusiast. Building the decentralized future one smart contract at a time.',
        skillsToTeach: ['Solidity', 'Web3', 'Smart Contracts'],
        skillsToLearn: ['React', 'Cloud Computing', 'Python'],
        points: 1100,
        credits: 60,
        sessionsCompleted: 22,
        rating: 4.6,
        totalRatings: 15,
        badges: ['🔗 Blockchain Pioneer', '🤝 Community Helper']
      },
      {
        name: 'Sneha Desai',
        email: 'sneha@iiit.edu',
        password: 'password123',
        college: 'IIIT Hyderabad',
        year: '4th Year',
        bio: 'Mobile app developer with expertise in React Native and Flutter. Love creating cross-platform experiences.',
        skillsToTeach: ['React Native', 'Flutter', 'Mobile Dev'],
        skillsToLearn: ['Backend Development', 'DevOps', 'ML'],
        points: 1800,
        credits: 110,
        sessionsCompleted: 28,
        rating: 4.8,
        totalRatings: 20,
        badges: ['📱 Mobile Expert', '⭐ 5-Star Rating']
      },
      {
        name: 'Vikram Patel',
        email: 'vikram@nit.edu',
        password: 'password123',
        college: 'NIT Surathkal',
        year: '2nd Year',
        bio: 'Data enthusiast learning Python and data structures. Good with SQL and data analysis.',
        skillsToTeach: ['SQL', 'Data Analysis', 'Excel'],
        skillsToLearn: ['Python', 'Data Structures', 'Machine Learning'],
        points: 850,
        credits: 40,
        sessionsCompleted: 12,
        rating: 4.5,
        totalRatings: 8,
        badges: ['📊 Data Wizard']
      }
    ]);

    console.log(`👥 Created ${users.length} users`);

    // Get user references
    const arjun = users[0];
    const priya = users[1];
    const rahul = users[2];
    const neha = users[3];
    const sneha = users[5];

    // Create sessions
    const sessions = await Session.create([
      {
        title: 'UI/UX Design Basics',
        mentor: priya._id,
        learner: arjun._id,
        date: new Date('2026-03-29'),
        time: '3:00 PM',
        status: 'upcoming'
      },
      {
        title: 'AWS Fundamentals',
        mentor: rahul._id,
        learner: arjun._id,
        date: new Date('2026-03-31'),
        time: '11:00 AM',
        status: 'upcoming'
      },
      {
        title: 'React Native Workshop',
        mentor: sneha._id,
        learner: arjun._id,
        date: new Date('2026-04-02'),
        time: '4:00 PM',
        status: 'upcoming'
      },
      {
        title: 'Python ML Session',
        mentor: arjun._id,
        learner: neha._id,
        date: new Date('2026-04-05'),
        time: '2:00 PM',
        status: 'upcoming'
      }
    ]);

    console.log(`📅 Created ${sessions.length} sessions`);

    // Create messages between Arjun and Priya
    const messages = await Message.create([
      { sender: priya._id, receiver: arjun._id, text: "Hey Arjun! I saw you want to learn UI/UX Design. I'd love to help! 😊" },
      { sender: arjun._id, receiver: priya._id, text: "Hi Priya! That's awesome. I've been wanting to get into Figma for a while now." },
      { sender: priya._id, receiver: arjun._id, text: "Great! Let's start with the basics. I'll walk you through the interface and we can do a simple project together." },
      { sender: arjun._id, receiver: priya._id, text: "Sounds perfect! And I can help you with Python and ML concepts in return. Fair trade? 🤝" },
      { sender: priya._id, receiver: arjun._id, text: "Absolutely! Let's start with Figma basics today. I'll share my screen during our video session. Ready?" },
      { sender: arjun._id, receiver: priya._id, text: "Let's do it! 🚀" },
      // Messages with Rahul
      { sender: rahul._id, receiver: arjun._id, text: "Hey! I'll share the AWS resources with you before our session." },
      { sender: arjun._id, receiver: rahul._id, text: "That would be great, thanks Rahul!" },
      // Messages with Neha
      { sender: neha._id, receiver: arjun._id, text: "Thanks for the ML tutorial! Really helpful." },
      { sender: arjun._id, receiver: neha._id, text: "Glad it helped! Let me know if you have questions." }
    ]);

    console.log(`💬 Created ${messages.length} messages`);

    // Create feedbacks
    const feedbacks = await Feedback.create([
      {
        fromUser: rahul._id,
        toUser: priya._id,
        sessionTitle: 'UI/UX Design Principles',
        rating: 5,
        tags: ['Clear Explanation', 'Helpful Examples', 'Patient Teacher'],
        comment: 'Priya is an amazing mentor! She explained Figma concepts so clearly. Highly recommend for anyone wanting to learn UI/UX design.',
        recommend: 'yes'
      },
      {
        fromUser: users[6]._id, // Vikram
        toUser: priya._id,
        sessionTitle: 'Prototyping Workshop',
        rating: 4,
        tags: ['Clear Explanation', 'Great Resources'],
        comment: 'Great session on prototyping! Learned a lot about user flows and wireframing. Would love more hands-on exercises next time.',
        recommend: 'yes'
      },
      {
        fromUser: priya._id,
        toUser: arjun._id,
        sessionTitle: 'Python for Data Science',
        rating: 5,
        tags: ['Clear Explanation', 'Patient Teacher', 'Helpful Examples'],
        comment: 'Arjun is a fantastic teacher! Made Python concepts really easy to understand.',
        recommend: 'yes'
      }
    ]);

    console.log(`⭐ Created ${feedbacks.length} feedbacks`);

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📧 Login credentials (all passwords: password123):');
    users.forEach(u => {
      console.log(`   ${u.name}: ${u.email}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seedData();
