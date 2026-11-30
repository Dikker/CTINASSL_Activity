const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../model/userModel');

// Get All Users
router.get('/', async (_request, response) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return response.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to retrieve users.',
      error: error.message,
    });
  }
});

// Get Single User by ID (Profile + Saved Delivery Address)
router.get('/:id', async (request, response) => {
  try {
    const user = await User.findById(request.params.id);
    if (!user) {
      return response.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    return response.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    return response.status(400).json({
      success: false,
      message: 'Invalid user ID.',
      error: error.message,
    });
  }
});

// Register / Create New User
const registerUser = async (request, response) => {
  try {
    const { fullName, name, email, phone, password } = request.body;
    const resolvedName = (fullName || name || '').trim();
    const normalizedEmail = (email || '').trim().toLowerCase();

    if (!resolvedName || !normalizedEmail || !password) {
      return response.status(400).json({
        success: false,
        message: 'Full name, email, and password are required.',
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return response.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      fullName: resolvedName,
      email: normalizedEmail,
      phone: (phone || '').trim(),
      password: hashedPassword,
    });

    await newUser.save();

    return response.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: newUser,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to create user.',
      error: error.message,
    });
  }
};

router.post('/create', registerUser);
router.post('/register', registerUser);

// Login User
router.post('/login', async (request, response) => {
  try {
    const { email, password } = request.body;
    const normalizedEmail = (email || '').trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return response.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return response.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return response.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    return response.status(200).json({
      success: true,
      message: `Welcome back, ${user.fullName}!`,
      user,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to sign in.',
      error: error.message,
    });
  }
});

// Update Profile Information
router.put('/update/:id', async (request, response) => {
  try {
    const user = await User.findById(request.params.id);
    if (!user) {
      return response.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const { fullName, name, email, phone } = request.body;

    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== user.email) {
        const duplicate = await User.findOne({ email: normalizedEmail });
        if (duplicate) {
          return response.status(409).json({
            success: false,
            message: 'Another account is already using this email.',
          });
        }
        user.email = normalizedEmail;
      }
    }

    if (fullName !== undefined || name !== undefined) {
      user.fullName = (fullName || name).trim();
    }

    if (phone !== undefined) {
      user.phone = phone.trim();
    }

    await user.save();

    return response.status(200).json({
      success: true,
      message: 'Profile information updated successfully.',
      user,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to update profile.',
      error: error.message,
    });
  }
});

// Update Default Delivery Address
router.put('/address/:id', async (request, response) => {
  try {
    const user = await User.findById(request.params.id);
    if (!user) {
      return response.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const { street, city, province, postalCode } = request.body;

    user.address = {
      street: (street ?? user.address?.street ?? '').trim(),
      city: (city ?? user.address?.city ?? '').trim(),
      province: (province ?? user.address?.province ?? '').trim(),
      postalCode: (postalCode ?? user.address?.postalCode ?? '').trim(),
    };

    await user.save();

    return response.status(200).json({
      success: true,
      message: 'Default delivery address saved.',
      address: user.address,
      user,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to update delivery address.',
      error: error.message,
    });
  }
});

// Update Account Password
router.put('/password/:id', async (request, response) => {
  try {
    const { currentPassword, newPassword } = request.body;

    if (!currentPassword || !newPassword) {
      return response.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
    }

    const user = await User.findById(request.params.id);
    if (!user) {
      return response.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return response.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return response.status(200).json({
      success: true,
      message: 'Account password updated successfully.',
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to update password.',
      error: error.message,
    });
  }
});

// Delete User by ID
router.delete('/delete/:id', async (request, response) => {
  try {
    const deleted = await User.findByIdAndDelete(request.params.id);
    if (!deleted) {
      return response.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    return response.status(200).json({
      success: true,
      message: 'User deleted successfully.',
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to delete user.',
      error: error.message,
    });
  }
});

module.exports = router;