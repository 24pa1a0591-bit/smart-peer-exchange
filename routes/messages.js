const express = require('express');
const Message = require('../models/Message');
const User = require('../models/User');
const auth = require('../middleware/auth');
const router = express.Router();

// GET /api/messages/contacts - Get list of chat contacts
router.get('/contacts', auth, async (req, res) => {
  try {
    // Find all users the current user has exchanged messages with
    const messages = await Message.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }]
    }).sort({ createdAt: -1 });

    // Get unique contact IDs
    const contactIds = new Set();
    messages.forEach(msg => {
      const otherId = msg.sender.toString() === req.user._id.toString()
        ? msg.receiver.toString()
        : msg.sender.toString();
      contactIds.add(otherId);
    });

    // Get contact details with last message
    const contacts = [];
    for (const contactId of contactIds) {
      const user = await User.findById(contactId).select('name isOnline');
      if (!user) continue;

      const lastMsg = messages.find(m =>
        (m.sender.toString() === contactId || m.receiver.toString() === contactId)
      );

      const unreadCount = await Message.countDocuments({
        sender: contactId,
        receiver: req.user._id,
        read: false
      });

      contacts.push({
        id: user._id,
        name: user.name,
        initials: user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
        isOnline: user.isOnline,
        lastMessage: lastMsg ? lastMsg.text.substring(0, 40) + (lastMsg.text.length > 40 ? '...' : '') : '',
        lastMessageTime: lastMsg ? lastMsg.createdAt : null,
        unreadCount
      });
    }

    res.json(contacts);
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ message: 'Server error getting contacts' });
  }
});

// GET /api/messages/:userId - Get chat history with a user
router.get('/:userId', auth, async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [
        { sender: req.user._id, receiver: req.params.userId },
        { sender: req.params.userId, receiver: req.user._id }
      ]
    })
    .sort({ createdAt: 1 })
    .limit(100);

    // Mark received messages as read
    await Message.updateMany(
      { sender: req.params.userId, receiver: req.user._id, read: false },
      { read: true }
    );

    const formatted = messages.map(msg => ({
      id: msg._id,
      text: msg.text,
      isSent: msg.sender.toString() === req.user._id.toString(),
      time: new Date(msg.createdAt).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
      createdAt: msg.createdAt
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error getting messages' });
  }
});

module.exports = router;
