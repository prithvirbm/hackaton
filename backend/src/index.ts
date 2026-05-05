import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

import pool from './db';

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

// Initialize DB schema
const initDB = async () => {
  try {
    const fs = require('fs');
    const path = require('path');
    const schema = fs.readFileSync(path.join(__dirname, '../schema.sql'), 'utf8');
    await pool.query(schema);
    console.log("Database schema initialized");
    
    // Seed if empty
    const { rows } = await pool.query('SELECT count(*) FROM chargers');
    if (parseInt(rows[0].count) === 0) {
       console.log("Seeding database...");
       // Insert a dummy user first
       const userRes = await pool.query("INSERT INTO users (username, email, password_hash, role) VALUES ('admin', 'admin@ev.com', 'hash', 'super_admin') RETURNING id");
       const adminId = userRes.rows[0].id;
       
       const seedQuery = `
         INSERT INTO chargers (provider_id, name, address, area, lat, lng, connector, power_kw, base_rate, status) VALUES
         ('${adminId}', 'Indiranagar Fast Charger', '100 Feet Rd', 'Indiranagar', 12.9784, 77.6408, 'CCS2', 150, 80, 'available'),
         ('${adminId}', 'Whitefield EV Hub', 'ITPL Main Rd', 'Whitefield', 12.9698, 77.7499, 'TYPE2', 50, 60, 'available'),
         ('${adminId}', 'Koramangala Charging Point', '80 Feet Rd', 'Koramangala', 12.9279, 77.6271, 'CCS2', 22, 45, 'busy')
       `;
       await pool.query(seedQuery);
       console.log("Database seeded");
    }
  } catch (err) {
    console.error("DB Initialization error:", err);
  }
};

initDB();


// API Endpoints
app.get('/api/chargers', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM chargers');
    // Map DB fields to frontend format
    const formatted = rows.map(r => ({
      id: r.id,
      name: r.name,
      lat: r.lat,
      lng: r.lng,
      power_kw: r.power_kw,
      price_per_hr: r.base_rate,
      status: r.status.toUpperCase(),
      connector_type: r.connector,
      address: r.address,
      area: r.area
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Alias for stations as requested by prompt
app.get('/api/stations', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM chargers');
    const formatted = rows.map(r => ({
      id: r.id,
      name: r.name,
      lat: r.lat,
      lng: r.lng,
      power_kw: r.power_kw,
      price_per_hr: r.base_rate,
      status: r.status.toUpperCase(),
      connector_type: r.connector,
      address: r.address,
      area: r.area
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/stations/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM chargers WHERE id = $1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Station not found' });
    const r = rows[0];
    res.json({
      id: r.id,
      name: r.name,
      lat: r.lat,
      lng: r.lng,
      power_kw: r.power_kw,
      price_per_hr: r.base_rate,
      status: r.status.toUpperCase(),
      connector_type: r.connector,
      address: r.address,
      area: r.area
    });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/stations/:id/reviews', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT r.*, u.username FROM reviews r JOIN users u ON r.reviewer_id = u.id WHERE r.charger_id = $1', [req.params.id]);
    const formatted = rows.map(r => ({
      user: r.username,
      vehicle: "EV", // Vehicle field is not in reviews table in SQL, but we can mock it or use a default
      rating: r.rating,
      comment: r.comment,
      timestamp: r.created_at
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/api/stations/:id/review', async (req, res) => {
  try {
    const { reviewer_id, rating, comment } = req.body;
    const { rows } = await pool.query(
      'INSERT INTO reviews (charger_id, reviewer_id, rating, comment) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.params.id, reviewer_id, rating, comment]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/api/chargers', async (req, res) => {
  try {
    const { provider_id, name, address, area, lat, lng, connector, power_kw, base_rate } = req.body;
    const { rows } = await pool.query(
      'INSERT INTO chargers (provider_id, name, address, area, lat, lng, connector, power_kw, base_rate, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *',
      [provider_id || '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', name, address || 'N/A', area || 'N/A', lat, lng, connector || 'CCS2', power_kw, base_rate, 'available']
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/api/bookings', (req, res) => {
  const { charger_id, driver_id, start_time, duration_mins } = req.body;
  const booking = { id: Date.now(), charger_id, driver_id, start_time, status: 'CONFIRMED' };
  bookings.push(booking);
  
  // Update charger status locally
  const charger = chargers.find(c => c.id === parseInt(charger_id));
  if(charger) charger.status = 'RESERVED';

  io.emit('charger_status_update', { charger_id, status: 'RESERVED' });
  res.json(booking);
});

app.get('/api/vehicles', (req, res) => {
  res.json([
    { name: 'Nexon EV', brand: 'Tata', capacity: 30.2, type: '4W' },
    { name: '450X', brand: 'Ather', capacity: 3.7, type: '2W' },
    { name: 'S1 Pro', brand: 'Ola', capacity: 4.0, type: '2W' },
    { name: 'ZS EV', brand: 'MG', capacity: 50.3, type: '4W' }
  ]);
});

// Real-time Simulation
io.on('connection', (socket) => {
  console.log('Client connected for charging simulation');
  socket.on('simulate_charging', (chargerId) => {
    let p = 0;
    const iv = setInterval(() => {
      p += 10;
      io.emit('charging_update', { chargerId, progress: p, cost: (p * 0.6).toFixed(0) + ' ₹', timeRemaining: (100-p) + 'm' });
      if (p >= 100) {
        clearInterval(iv);
        const charger = chargers.find(c => c.id === parseInt(chargerId));
        if(charger) charger.status = 'AVAILABLE';
        io.emit('charger_status_update', { charger_id: chargerId, status: 'AVAILABLE' });
      }
    }, 1000);
  });
});

server.listen(5000, () => console.log('Zero-Dependency P2P Backend running on 5000'));
