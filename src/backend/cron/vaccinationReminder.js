const cron = require('node-cron');
const db = require('../db');
const { sendEmail } = require('../services/email.service');

function initVaccinationCron() {
  // Run every day at 8:00 AM system time
  cron.schedule('0 8 * * *', async () => {
    console.log('[CRON] ⏰ Running daily vaccination reminder check...');
    try {
      // Find vaccinations due exactly tomorrow (CURDATE() + INTERVAL 1 DAY)
      // Only selecting records that have a valid phone number length (assume > 5 chars)
      const query = `
        SELECT pet_name, vaccine_name, email, next_due_date, vaccination_id
        FROM vaccinations 
        WHERE status = 'Pending'
          AND DATE(next_due_date) = DATE_ADD(CURDATE(), INTERVAL 1 DAY)
          AND email IS NOT NULL
      `;
      
      const [rows] = await db.query(query);
      
      if (rows.length === 0) {
        console.log('[CRON] ℹ️ No vaccinations due tomorrow.');
        return;
      }
      
      console.log(`[CRON] 📅 Found ${rows.length} vaccinations due tomorrow. Sending reminders...`);
      
      for (const record of rows) {
        // Format the date for the message as DD/MM/YYYY
        let dueDateStr = '';
        if (record.next_due_date) {
            const d = new Date(record.next_due_date);
            dueDateStr = d.toLocaleDateString('en-GB'); 
        }

        const subject = `Vaccination Reminder: ${record.pet_name} | Shree Shraswathi Pet Medical`;
        const message = `Dear Customer,

This is a professional reminder from Shree Shraswathi Pet Medical regarding your pet, ${record.pet_name}. 

${record.pet_name} is due for their ${record.vaccine_name} vaccination tomorrow (${dueDateStr}). 

Vaccination ID: ${record.vaccination_id}
Please visit our clinic at your earliest convenience for the scheduled vaccination.

Thank you for choosing Shree Shraswathi Pet Medical for your pet's healthcare needs.

Best regards,
Shree Shraswathi Pet Medical Team`;
        
        await sendEmail(record.email, subject, message);
      }
      
      console.log('[CRON] ✅ All daily reminders processed.');

    } catch (error) {
      console.error('[CRON] ❌ Error checking vaccination reminders:', error);
    }
  });

  console.log('[CRON] ⚙️ Vaccination reminder cron job initialized. (Runs daily at 08:00 AM)');
}

module.exports = initVaccinationCron;
