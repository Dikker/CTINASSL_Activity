require('dotenv').config();
const express = require('express');
const cors = require('cors');

const connectDB = require('./components/config/dbConnect');
const userController = require('./components/controller/userController');
const orderController = require('./components/controller/orderController');
const otpRoutes = require('./components/routes/otpRoutes');

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json());

app.use('/users', userController);
app.use('/orders', orderController);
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