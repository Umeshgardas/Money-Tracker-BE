const express = require('express');
const router = express.Router();
const Person = require('../models/Person');
const Transaction = require('../models/Transaction');

// Get all persons
router.get('/persons', async (req, res) => {
  try {
    const persons = await Person.find().sort({ createdAt: -1 });
    res.json(persons);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single person
router.get('/persons/:id', async (req, res) => {
  try {
    const person = await Person.findById(req.params.id);
    if (!person) return res.status(404).json({ message: 'Person not found' });
    res.json(person);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create person
router.post('/persons', async (req, res) => {
  try {
    // Generate random avatar color if not provided
    if (!req.body.avatarColor) {
      req.body.avatarColor = `#${Math.floor(Math.random()*16777215).toString(16)}`;
    }
    
    // Set last transaction date
    if (!req.body.lastTransaction) {
      req.body.lastTransaction = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
    
    const person = new Person(req.body);
    const savedPerson = await person.save();
    
    // Create a transaction record if amount is lent
    if (req.body.totalLent > 0) {
      const transaction = new Transaction({
        personId: savedPerson._id,
        personName: savedPerson.name,
        amount: req.body.totalLent,
        type: 'lent',
        description: `Lent money to ${savedPerson.name}`,
        date: savedPerson.lastTransaction,
        time: new Date().toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: true 
        }),
        category: req.body.cardType || 'General'
      });
      await transaction.save();
    }
    
    res.status(201).json(savedPerson);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update person
router.put('/persons/:id', async (req, res) => {
  try {
    const person = await Person.findById(req.params.id);
    if (!person) return res.status(404).json({ message: 'Person not found' });
    
    // Get old values before update
    const oldTotalLent = person.totalLent;
    const oldAmountOwed = person.amountOwed;
    
    // Update person
    const updatedPerson = await Person.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    // Create transaction if totalLent changed
    if (req.body.totalLent !== oldTotalLent) {
      const transaction = new Transaction({
        personId: updatedPerson._id,
        personName: updatedPerson.name,
        amount: Math.abs(req.body.totalLent - oldTotalLent),
        type: req.body.totalLent > oldTotalLent ? 'lent' : 'received',
        description: req.body.totalLent > oldTotalLent 
          ? `Added more money lent to ${updatedPerson.name}`
          : `Received some money back from ${updatedPerson.name}`,
        date: updatedPerson.lastTransaction,
        time: new Date().toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: true 
        }),
        category: updatedPerson.cardType || 'General'
      });
      await transaction.save();
    }
    
    // Create transaction if amountOwed changed (payment made)
    if (req.body.amountOwed < oldAmountOwed) {
      const paymentAmount = oldAmountOwed - req.body.amountOwed;
      const transaction = new Transaction({
        personId: updatedPerson._id,
        personName: updatedPerson.name,
        amount: paymentAmount,
        type: 'received',
        description: `Payment received from ${updatedPerson.name}`,
        date: updatedPerson.lastTransaction,
        time: new Date().toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: true 
        }),
        category: 'Payment'
      });
      await transaction.save();
    }
    
    res.json(updatedPerson);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete person
router.delete('/persons/:id', async (req, res) => {
  try {
    // Delete associated transactions first
    await Transaction.deleteMany({ personId: req.params.id });
    
    // Delete the person
    const deletedPerson = await Person.findByIdAndDelete(req.params.id);
    if (!deletedPerson) return res.status(404).json({ message: 'Person not found' });
    
    res.json({ message: 'Person deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all transactions
router.get('/transactions', async (req, res) => {
  try {
    const transactions = await Transaction.find().sort({ createdAt: -1 }).limit(50);
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get transactions for a specific person
router.get('/transactions/person/:personId', async (req, res) => {
  try {
    const transactions = await Transaction.find({ personId: req.params.personId }).sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a transaction
router.post('/transactions', async (req, res) => {
  try {
    const transaction = new Transaction(req.body);
    const savedTransaction = await transaction.save();
    
    // Update person's last transaction date
    await Person.findByIdAndUpdate(req.body.personId, {
      lastTransaction: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    });
    
    res.status(201).json(savedTransaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;