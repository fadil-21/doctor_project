const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: {
    type: String,
    required: function passwordRequired() {
      return this.authProvider === 'local';
    }
  },
  authProvider: { type: String, enum: ['local', 'google', 'phone'], default: 'local' },
  firebaseUid: { type: String, unique: true, sparse: true },
  role: { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient' },
  phone: { type: String, default: '' },
  dateOfBirth: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
