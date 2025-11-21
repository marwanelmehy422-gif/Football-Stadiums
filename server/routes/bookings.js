import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// Replace the existing POST route with this updated version
router.post('/', async (req, res) => {
  try {
    const { stadium_id, customer_name, customer_phone, customer_email, booking_date, start_time, end_time, total_price } = req.body;
    
    // Check for overlapping bookings
    const overlapCheck = await pool.query(
      `SELECT * FROM bookings 
       WHERE stadium_id = $1 
       AND booking_date = $2 
       AND status = 'confirmed'
       AND (
         (start_time <= $3 AND end_time > $3) OR  -- New booking starts during existing booking
         (start_time < $4 AND end_time >= $4) OR  -- New booking ends during existing booking
         (start_time >= $3 AND end_time <= $4)    -- Existing booking is completely within new booking
       )`,
      [stadium_id, booking_date, start_time, end_time]
    );

    if (overlapCheck.rows.length > 0) {
      return res.status(400).json({ 
        error: 'هذا الموعد محجوز بالفعل. الرجاء اختيار وقت آخر.',
        conflictingBookings: overlapCheck.rows
      });
    }
    
    // If no overlap, proceed with booking
    const result = await pool.query(
      `INSERT INTO bookings (stadium_id, customer_name, customer_phone, customer_email, booking_date, start_time, end_time, total_price, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'confirmed') RETURNING *`,
      [stadium_id, customer_name, customer_phone, customer_email, booking_date, start_time, end_time, total_price]
    );
    
    res.json({ message: 'تم الحجز بنجاح', booking: result.rows[0] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Also update the availability check route to be more accurate
router.get('/availability/:stadium_id', async (req, res) => {
  try {
    const { stadium_id } = req.params;
    const { date, start_time, end_time } = req.query;
    
    const result = await pool.query(
      `SELECT * FROM bookings 
       WHERE stadium_id = $1 
       AND booking_date = $2 
       AND status = 'confirmed'
       AND (
         (start_time <= $3 AND end_time > $3) OR
         (start_time < $4 AND end_time >= $4) OR
         (start_time >= $3 AND end_time <= $4)
       )`,
      [stadium_id, date, start_time || '00:00', end_time || '23:59']
    );
    
    res.json({ 
      available: result.rows.length === 0,
      existingBookings: result.rows 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


router.put('/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      'UPDATE bookings SET status = $1 WHERE id = $2 RETURNING *',
      ['cancelled', id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'الحجز غير موجود' });
    }
    
    res.json({ message: 'تم إلغاء الحجز', booking: result.rows[0] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;