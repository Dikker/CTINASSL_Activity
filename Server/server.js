require('dotenv').config();
const express = require('express');
const cors = require('cors');

const connectDB = require('./components/config/dbConnect');
const authMiddleware = require('./components/middleware/authMiddleware');
const userRoutes = require('./components/routes/userRoutes');
const orderController = require('./components/controller/orderController');
const otpRoutes = require('./components/routes/otpRoutes');

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

app.use('/users', userRoutes);
app.use('/orders', authMiddleware, orderController);
app.use('/otp', otpRoutes);

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database connection error:', err.message);
  });