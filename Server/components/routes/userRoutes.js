const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  registerUser,
  loginUser,
  getCurrentUser,
  getUserById,
  checkEmailExists,
  resetPassword,
  updateUserProfile,
  updateUserPassword,
  updateUserAddress,
  deleteUser,
} = require('../controller/userController');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/check-email', checkEmailExists);
router.post('/reset-password', resetPassword);

router.get('/me', authMiddleware, getCurrentUser);
router.get('/:id', authMiddleware, getUserById);

router.put('/update/:id', authMiddleware, updateUserProfile);
router.put('/:id', authMiddleware, updateUserProfile);
router.put('/:id/profile', authMiddleware, updateUserProfile);

router.put('/password/:id', authMiddleware, updateUserPassword);
router.put('/:id/password', authMiddleware, updateUserPassword);

router.put('/address/:id', authMiddleware, updateUserAddress);
router.put('/:id/address', authMiddleware, updateUserAddress);

router.delete('/:id', authMiddleware, deleteUser);

module.exports = router;