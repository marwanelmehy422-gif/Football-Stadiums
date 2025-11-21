import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import stadiumsRoutes from './routes/stadiums.js';
import bookingsRoutes from './routes/bookings.js';

dotenv.config();

const app = express();
const PORT = process.env.SERVER_PORT || 3000;


app.use(cors());
app.use(express.json());

// Routes
app.use('/api/stadiums', stadiumsRoutes);
app.use('/api/bookings', bookingsRoutes);

// Route أساسية
app.get('/', (req, res) => {
  res.json({ message: 'مرحباً في نظام حجز ملاعب كرة القدم!' });
});


app.listen(PORT, () => {
  console.log(` الخادم يعمل على http://localhost:${PORT}`);
});