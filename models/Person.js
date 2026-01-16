const mongoose = require('mongoose');

const personSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    trim: true
  },
  totalLent: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  amountOwed: {
    type: Number,
    required: true,
    default: 0
  },
  lastTransaction: {
    type: String,
    default: () => new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  },
  cardType: {
    type: String,
    default: 'Gpay'
  },
  cardNumber: {
    type: String,
    trim: true
  },
  avatarColor: {
    type: String,
    default: () => `#${Math.floor(Math.random()*16777215).toString(16)}`
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Person', personSchema);