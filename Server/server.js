const express = require('express');
const cors = require('cors');
const connectDB = require('./components/config/dbConnect');
const UserRoutes = require('./components/controller/userController');
const OrderRoutes = require('./components/controller/orderController');

const app = express();
const PORT = process.env.PORT || 8000;

connectDB();

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (_request, response) => {
  response.status(200).json({
    status: 'OK',
    service: 'PARADOX API Server',
  });
});

app.use('/users', UserRoutes);
app.use('/orders', OrderRoutes);

const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

server.on('error', (error) => {
  console.error('Error starting server:', error);
  process.exit(1);
});