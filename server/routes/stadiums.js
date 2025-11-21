import express from 'express';
import pool from '../config/database.js';

const router = express.Router();


router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM stadiums');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


router.get('/search', async (req, res) => {
  try {
    const { city, type, max_price } = req.query;
    let query = 'SELECT * FROM stadiums WHERE 1=1';
    const params = [];
    
    if (city) {
      params.push(city);
      query += ` AND city = $${params.length}`;
    }
    
    if (type) {
      params.push(type);
      query += ` AND type = $${params.length}`;
    }
    
    if (max_price) {
      params.push(max_price);
      query += ` AND price_per_hour <= $${params.length}`;
    }
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


router.get('/:id/opening-hours', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT opening_hours FROM stadiums WHERE id = $1',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'الملعب غير موجود' });
    }
    
    res.json({ opening_hours: result.rows[0].opening_hours });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;