console.log("🔥 THIS server.js IS RUNNING 🔥");
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// 👇 PASTE IT RIGHT HERE (TEMPORARY)
console.log("ENV CHECK:", {
  DB_USER: process.env.DB_USER,
  DB_PASSWORD: process.env.DB_PASSWORD ? "LOADED" : "MISSING",
  DB_NAME: process.env.DB_NAME,
});

const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const productRoutes = require('./routes/product.routes');
const billingRoutes = require('./routes/billing.routes');
const vaccinationRoutes = require('./routes/vaccination.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const initVaccinationCron = require('./cron/vaccinationReminder');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: '*' }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/vaccinations', vaccinationRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Initialize Cron Jobs
initVaccinationCron();

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
