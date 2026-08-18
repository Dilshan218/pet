const db = require('../db');

async function getAnalytics(req, res) {
  try {
    // 1. Yearly Revenue
    const [yearly] = await db.query(`
      SELECT YEAR(created_at) as year, COALESCE(SUM(total_amount), 0) as revenue 
      FROM bills 
      GROUP BY YEAR(created_at)
      ORDER BY year ASC
    `);

    // 2. Monthly Revenue (Current Year)
    const [monthly] = await db.query(`
      SELECT MONTH(created_at) as month_num, DATE_FORMAT(created_at, '%b') as month, COALESCE(SUM(total_amount), 0) as revenue 
      FROM bills 
      WHERE YEAR(created_at) = YEAR(CURDATE()) 
      GROUP BY month_num, month 
      ORDER BY month_num ASC
    `);

    // 3. Daily Revenue (Current Month)
    const [daily] = await db.query(`
      SELECT DAY(created_at) as day_num, CONCAT('Day ', DAY(created_at)) as day, COALESCE(SUM(total_amount), 0) as revenue 
      FROM bills 
      WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE()) 
      GROUP BY day_num, day 
      ORDER BY day_num ASC
    `);

    // 4. Category-wise Distribution
    const [category] = await db.query(`
      SELECT category as name, COUNT(*) as value 
      FROM products 
      GROUP BY category
    `);

    res.json({
      yearly: (yearly || []).map(r => ({ ...r, revenue: Number(r.revenue) })),
      monthly: (monthly || []).map(r => ({ ...r, revenue: Number(r.revenue) })),
      daily: (daily || []).map(r => ({ ...r, revenue: Number(r.revenue) })),
      category: (category || []).map(r => ({ ...r, value: Number(r.value) }))
    });
  } catch (err) {
    console.error('Analytics Error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
}

module.exports = { getAnalytics };
