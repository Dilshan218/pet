const db = require('../db');
const { sendEmail } = require('../services/email.service');


async function getAllBills(req, res) {
  try {
    const [rows] = await db.query('SELECT id, total_amount, phone_number, created_at FROM bills ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch bills' });
  }
}

async function createBill(req, res) {
  const connection = await db.getConnection();
  try {
    const { items, vaccinations, phone_number, email } = req.body; 
    const hasItems = Array.isArray(items) && items.length > 0;
    const hasVaccinations = Array.isArray(vaccinations) && vaccinations.length > 0;
    let total = items.reduce((sum, i) => sum + Number(i.price) * Number(i.quantity), 0);
    await connection.beginTransaction();
    const [billResult] = await connection.query(
      'INSERT INTO bills (total_amount, phone_number) VALUES (?, ?)',
      [total, phone_number || null]
    );
    const billId = billResult.insertId;
    if (hasItems) {
      for (const item of items) {
        await connection.query(
          'INSERT INTO bill_items (bill_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
          [billId, item.productId, item.quantity, item.price]
        );
        await connection.query(
          'UPDATE products SET stock = stock - ? WHERE id = ?',
          [item.quantity, item.productId]
        );
      }
    }
    if (hasVaccinations) {
      for (const v of vaccinations) {
        let currentVaccinationId = v.vaccination_id; // This will be null for new courses
        const amt = Number(v.amount) || 0;

        if (currentVaccinationId) {
          // Update existing pending record to Completed
          await connection.query(
            'UPDATE vaccinations SET status = "Completed", amount = ?, bill_id = ?, vaccination_date = ?, email = ? WHERE vaccination_id = ? AND status = "Pending"',
            [amt, billId, v.vaccination_date, email || null, currentVaccinationId]
          );
        } else {
          // New vaccination course: Create the first Completed record
          const [vacResult] = await connection.query(
            'INSERT INTO vaccinations (pet_name, vaccine_name, email, vaccination_date, amount, bill_id, phone_number, status) VALUES (?, ?, ?, ?, ?, ?, ?, "Completed")',
            [v.pet_name, v.vaccine_name, email || null, v.vaccination_date, amt, billId, phone_number || null]
          );
          currentVaccinationId = `VAC${vacResult.insertId}`;
          await connection.query(
            'UPDATE vaccinations SET vaccination_id = ? WHERE id = ?',
            [currentVaccinationId, vacResult.insertId]
          );
        }

        // If a next round is provided, insert a new separate Pending record
        if (v.next_due_date) {
            await connection.query(
                'INSERT INTO vaccinations (pet_name, vaccine_name, email, phone_number, vaccination_id, next_due_date, status) VALUES (?, ?, ?, ?, ?, ?, "Pending")',
                [v.pet_name, v.vaccine_name, email || null, phone_number || null, currentVaccinationId, v.next_due_date]
            );

            // Send registration email for the next dose
            if (email) {
                const dueDateStr = new Date(v.next_due_date).toLocaleDateString('en-GB');
                const subject = `Upcoming Vaccination Scheduled - ${v.pet_name} | Shree Shraswathi Pet Medical`;
                const message = `Dear Customer,

We have scheduled the next vaccination for your pet, ${v.pet_name}.

Vaccination ID: ${currentVaccinationId}
Vaccine: ${v.vaccine_name}
Last Administered: ${new Date(v.vaccination_date).toLocaleDateString('en-GB')}
Next Due Date: ${dueDateStr}

Thank you for choosing Shree Shraswathi Pet Medical.

Best regards,
Shree Shraswathi Pet Medical Team`;
                
                sendEmail(email, subject, message).catch(e => console.error('Failed registration Email:', e));
            }
        } else {
            // No next due date -> just send confirmation for the current dose
            if (email) {
                const subject = `Vaccination Completed - ${v.pet_name} | Shree Shraswathi Pet Medical`;
                const message = `Dear Customer,

The vaccination for your pet, ${v.pet_name}, has been successfully completed.

Vaccination ID: ${currentVaccinationId}
Vaccine: ${v.vaccine_name}
Administered on: ${new Date(v.vaccination_date).toLocaleDateString('en-GB')}

Thank you for visiting Shree Shraswathi Pet Medical.

Best regards,
Shree Shraswathi Pet Medical Team`;
                
                sendEmail(email, subject, message).catch(e => console.error('Failed completion Email:', e));
            }
        }
      }
    }
    await connection.commit();
    res.status(201).json({ id: billId, total_amount: total });
  } catch (err) {
    if (connection) await connection.rollback();
    console.error('CRITICAL BILLING ERROR:', err);
    // Let's also write to a log file we can read
    require('fs').appendFileSync('billing_error.log', new Date().toISOString() + ': ' + err.stack + '\n');
    res.status(500).json({ error: 'Failed to create bill' });
  } finally {
    connection.release();
  }
}

async function getBillItems(req, res) {
  try {
    const billId = Number(req.params.id);
    const [rows] = await db.query(
      `SELECT bi.id, bi.bill_id, bi.product_id, bi.quantity, bi.price, p.name AS product_name, p.category
       FROM bill_items bi
       LEFT JOIN products p ON p.id = bi.product_id
       WHERE bi.bill_id = ?
       ORDER BY bi.id`,
      [billId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch bill items' });
  }
}

const LOW_STOCK_THRESHOLD = 15;

async function getDashboardStats(req, res) {
  try {
    const [[{ totalProducts }]] = await db.query('SELECT COUNT(*) AS totalProducts FROM products');
    const [[{ totalBills }]] = await db.query('SELECT COUNT(*) AS totalBills FROM bills');
    const [[today]] = await db.query(
      "SELECT COALESCE(SUM(total_amount), 0) AS todayRevenue, COUNT(*) AS todayBills FROM bills WHERE DATE(created_at) = CURDATE()"
    );
    const [[total]] = await db.query(
      "SELECT COALESCE(SUM(total_amount), 0) AS totalRevenue FROM bills"
    );

    const [lowStockRows] = await db.query(
      'SELECT id, name, price, stock, category, manufacturing_date, expiry_date FROM products WHERE stock < ? ORDER BY stock ASC',
      [LOW_STOCK_THRESHOLD]
    );

    const [expiringRows] = await db.query(
      `SELECT id, name, price, stock, category, manufacturing_date, expiry_date FROM products 
       WHERE category != 'Accessories' 
       AND expiry_date IS NOT NULL 
       AND expiry_date <= DATE_ADD(CURDATE(), INTERVAL 10 DAY) 
       AND expiry_date >= CURDATE()
       ORDER BY expiry_date ASC`
    );

    const [expiredRows] = await db.query(
      `SELECT id, name, price, stock, category, manufacturing_date, expiry_date FROM products 
       WHERE category != 'Accessories' 
       AND expiry_date IS NOT NULL 
       AND expiry_date < CURDATE()
       ORDER BY expiry_date DESC`
    );

    res.json({
      totalProducts: totalProducts || 0,
      totalBills: totalBills || 0,
      todayBills: today?.todayBills || 0,
      totalRevenue: Number(total?.totalRevenue) || 0,
      todayRevenue: Number(today?.todayRevenue) || 0,
      lowStockProducts: lowStockRows || [],
      expiringSoonProducts: expiringRows || [],
      expiredProducts: expiredRows || [],
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
}

module.exports = { getAllBills, createBill, getBillItems, getDashboardStats };
