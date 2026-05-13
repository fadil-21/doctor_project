const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { verifyFirebaseToken } = require('../config/firebaseAdmin');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '7d' });

const buildAuthResponse = async (user) => {
  let doctorProfile = null;
  if (user.role === 'doctor') {
    doctorProfile = await Doctor.findOne({ email: user.email });
    if (!doctorProfile) throw new Error('Doctor profile not found');
  }

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    doctorId: doctorProfile?._id,
    token: generateToken(user._id)
  };
};

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, dateOfBirth } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'All fields required' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashed,
      authProvider: 'local',
      role: 'patient',
      phone,
      dateOfBirth
    });

    res.status(201).json(await buildAuthResponse(user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    if (user.authProvider !== 'local') {
      return res.status(400).json({ message: `Use ${user.authProvider} login for this account` });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });

    if (role && user.role !== role) {
      return res.status(403).json({ message: `Please use the ${user.role} login` });
    }

    res.json(await buildAuthResponse(user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const OAUTH_DENIED_FOR_STAFF_MESSAGE =
  'Google and phone sign-in are for patients only. Use email and password on the Doctor or Admin tab.';

// POST /api/auth/firebase/google
router.post('/firebase/google', async (req, res) => {
  try {
    const { idToken, role = 'patient' } = req.body;
    if (!idToken) return res.status(400).json({ message: 'Firebase token is required' });

    const decoded = await verifyFirebaseToken(idToken);
    if (!decoded.email) return res.status(400).json({ message: 'Google account email not found' });

    if (role !== 'patient') {
      return res.status(403).json({ message: OAUTH_DENIED_FOR_STAFF_MESSAGE });
    }

    let user = await User.findOne({
      $or: [{ firebaseUid: decoded.uid }, { email: decoded.email.toLowerCase() }]
    });

    if (!user) {
      user = await User.create({
        name: decoded.name || decoded.email.split('@')[0],
        email: decoded.email.toLowerCase(),
        role: 'patient',
        phone: decoded.phone_number || '',
        firebaseUid: decoded.uid,
        authProvider: 'google'
      });
    } else {
      user.firebaseUid = user.firebaseUid || decoded.uid;
      user.authProvider = 'google';
      user.name = user.name || decoded.name || user.email.split('@')[0];
      if (!user.phone && decoded.phone_number) user.phone = decoded.phone_number;
      await user.save();
    }

    if (user.role !== 'patient') {
      return res.status(403).json({ message: OAUTH_DENIED_FOR_STAFF_MESSAGE });
    }

    res.json(await buildAuthResponse(user));
  } catch (err) {
    const status = err.message === 'Doctor profile not found' ? 403 : err.statusCode || 401;
    res.status(status).json({ message: err.message || 'Google login failed' });
  }
});

// POST /api/auth/firebase/phone
router.post('/firebase/phone', async (req, res) => {
  try {
    const { idToken, role = 'patient', name = '' } = req.body;
    if (!idToken) return res.status(400).json({ message: 'Firebase token is required' });

    const decoded = await verifyFirebaseToken(idToken);
    if (!decoded.phone_number) return res.status(400).json({ message: 'Phone number not found in token' });

    if (role !== 'patient') {
      return res.status(403).json({ message: OAUTH_DENIED_FOR_STAFF_MESSAGE });
    }

    const syntheticEmail = decoded.email || `${decoded.uid}@phone.local`;

    let user = await User.findOne({
      $or: [{ firebaseUid: decoded.uid }, { phone: decoded.phone_number }, { email: syntheticEmail.toLowerCase() }]
    });

    if (!user) {
      user = await User.create({
        name: name || 'Phone User',
        email: syntheticEmail.toLowerCase(),
        role: 'patient',
        phone: decoded.phone_number,
        firebaseUid: decoded.uid,
        authProvider: 'phone'
      });
    } else {
      user.firebaseUid = user.firebaseUid || decoded.uid;
      user.authProvider = 'phone';
      user.phone = decoded.phone_number;
      if (name && !user.name) user.name = name;
      await user.save();
    }

    if (user.role !== 'patient') {
      return res.status(403).json({ message: OAUTH_DENIED_FOR_STAFF_MESSAGE });
    }

    res.json(await buildAuthResponse(user));
  } catch (err) {
    const status = err.message === 'Doctor profile not found' ? 403 : err.statusCode || 401;
    res.status(status).json({ message: err.message || 'Phone login failed' });
  }
});

module.exports = router;
