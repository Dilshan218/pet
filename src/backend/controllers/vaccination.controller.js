const db = require('../db');
const { sendEmail } = require('../services/email.service');


async function list(req, res) {
  try {
    const { bill_id, vaccination_id } = req.query;
    let sql = `
      SELECT
        vaccination_id,
        pet_name,
        vaccine_name,
        phone_number,
        email,
        vaccination_date,
        next_due_date,
        status,
        bill_id,
        amount,
        id AS record_id,
        'manual' AS source
      FROM vaccinations
      UNION
      SELECT
        NULL AS vaccination_id,
        'Unknown' AS pet_name,
        p.name AS vaccine_name,
        b.phone_number AS phone_number,
        NULL AS email,
        DATE(b.created_at) AS vaccination_date,
        NULL AS next_due_date,
        'Pending' AS status,
        bi.bill_id as bill_id,
        bi.price AS amount,
        bi.id AS record_id,
        'billing' AS source
      FROM bill_items bi
      JOIN bills b ON bi.bill_id = b.id
      JOIN products p ON bi.product_id = p.id
      WHERE p.category = 'Vaccines'
      AND NOT EXISTS (
        SELECT 1 FROM vaccinations v 
        WHERE v.vaccine_name = p.name 
        AND v.phone_number = b.phone_number 
        AND DATE(v.vaccination_date) = DATE(b.created_at)
          )
      `;
  
      sql = `SELECT * FROM (${sql}) AS combined_results`;
      const params = [];
      const conditions = [];
  
      if (bill_id) {
        conditions.push(`bill_id = ?`);
        params.push(bill_id);
      }
      
      if (vaccination_id) {
        conditions.push(`vaccination_id LIKE ?`);
        params.push(`%${vaccination_id}%`);
      }

      if (conditions.length > 0) {
        sql += ` WHERE ` + conditions.join(' AND ');
      }
  
      // Prioritize exact matches if vaccination_id is provided
      if (vaccination_id) {
        sql += ` ORDER BY (vaccination_id = ?) DESC, vaccination_date DESC`;
        params.push(vaccination_id);
      } else {
        sql += ` ORDER BY vaccination_date DESC`;
      }
  
      const [rows] = await db.query(sql, params);
      res.json(rows);
    } catch (err) {
      console.error('List error:', err);
      res.status(500).json({ error: 'Failed to fetch vaccinations' });
    }
  }
  
  async function searchPendingVaccinations(req, res) {
    try {
      const { phone_number, pet_name } = req.query;
      
      let sql = `
        SELECT id, vaccination_id, pet_name, vaccine_name, next_due_date, phone_number, email, status
        FROM vaccinations 
        WHERE status = 'Pending'
      `;
      const params = [];
  
      if (phone_number || pet_name) {
        sql += ` AND (`;
        const conditions = [];
        if (phone_number) {
          conditions.push(`phone_number LIKE ?`);
          params.push(`%${phone_number}%`);
        }
        if (pet_name) {
          conditions.push(`pet_name LIKE ?`);
          params.push(`%${pet_name}%`);
        }
        sql += conditions.join(' OR ') + `)`;
      } else {
          return res.json([]);
      }
  
      sql += ` ORDER BY next_due_date ASC LIMIT 20`;
  
      const [rows] = await db.query(sql, params);
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to search pending vaccinations' });
    }
  }
  
  async function create(req, res) {
    try {
      const { pet_name, vaccine_name, phone_number, email, vaccination_date, next_due_date } = req.body;
      if (!pet_name || !vaccine_name || !vaccination_date) {
        return res.status(400).json({ error: 'Pet name, vaccine name, and vaccination date are required' });
      }

      // Record first dose as Completed
      const [result] = await db.query(
        'INSERT INTO vaccinations (pet_name, vaccine_name, phone_number, email, vaccination_date, status) VALUES (?, ?, ?, ?, ?, "Completed")',
        [pet_name, vaccine_name, phone_number || null, email || null, vaccination_date]
      );

      const insertId = result.insertId;
      const sequentialId = `VAC${insertId}`;
      await db.query('UPDATE vaccinations SET vaccination_id = ? WHERE id = ?', [sequentialId, insertId]);

      // If a next due date was given, create a second Pending record (Placeholder)
      if (next_due_date) {
        await db.query(
          'INSERT INTO vaccinations (pet_name, vaccine_name, phone_number, email, vaccination_id, next_due_date, status) VALUES (?, ?, ?, ?, ?, ?, "Pending")',
          [pet_name, vaccine_name, phone_number || null, email || null, sequentialId, next_due_date]
        );

        // Notify customer about registration
        if (email) {
            const dueDateStr = new Date(next_due_date).toLocaleDateString('en-GB');
            const subject = `Vaccination Scheduled - ${pet_name} | Shree Shraswathi Pet Medical`;
            const message = `Dear Customer,

We have successfully registered ${pet_name} for the ${vaccine_name} vaccination course.

Vaccination ID: ${sequentialId}
First dose administered: ${new Date(vaccination_date).toLocaleDateString('en-GB')}
Next dose due: ${dueDateStr}

Thank you for visiting Shree Shraswathi Pet Medical.

Best regards,
Shree Shraswathi Pet Medical Team`;
            sendEmail(email, subject, message).catch(e => console.error('Failed registration Email:', e));
        }
      } else {
          // No next dose, just confirmation
          if (email) {
              const subject = `Vaccination Recorded - ${pet_name} | Shree Shraswathi Pet Medical`;
              const message = `Dear Customer,

The vaccination for your pet, ${pet_name}, has been recorded.

Vaccination ID: ${sequentialId}
Vaccine: ${vaccine_name}
Administered Date: ${new Date(vaccination_date).toLocaleDateString('en-GB')}

Thank you for choosing Shree Shraswathi Pet Medical.

Best regards,
Shree Shraswathi Pet Medical Team`;
              sendEmail(email, subject, message).catch(e => console.error('Failed record Email:', e));
          }
      }

      res.status(201).json({ id: insertId, message: 'Vaccination recorded successfully' });
    } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to record vaccination' });
  }
}

const { sendSMS } = require('../services/sms.service');

async function testEmail(req, res) {
  try {
    const email = req.body.email || "test@example.com";
    const subject = "Test Email from Pet Clinic";
    const message = "This is a TEST Email from Pet Clinic Backend! Your email service is working.";
    
    await sendEmail(email, subject, message);
    
    res.json({ message: "Test Email triggered! Check your backend terminal window for the mock output." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to trigger test email' });
  }
}

module.exports = { list, create, testEmail, searchPendingVaccinations };
