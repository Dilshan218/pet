const axios = require('axios');

async function sendSMS(phoneNumber, message) {
  try {
    const whapiToken = process.env.WHAPI_TOKEN;

    if (whapiToken) {
      console.log(`[WHATSAPP SERVICE] 🚀 Sending WhatsApp message via Whapi.Cloud to ${phoneNumber}...`);
      
      // Whapi requires the phone number with country code, but NO '+' sign
      let formattedPhone = phoneNumber.trim().replace('+', '');
      if (formattedPhone.length === 10) {
        formattedPhone = '91' + formattedPhone; 
      }

      const response = await axios.post(
        `https://gate.whapi.cloud/messages/text`,
        {
          typing_time: 0,
          to: formattedPhone,
          body: message
        },
        {
          headers: {
            'Authorization': `Bearer ${whapiToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log(`[WHATSAPP SERVICE] ✅ Whapi.Cloud message sent successfully! Msg ID: ${response.data.message_id || 'Unknown'}`);
      return true;
      
    } else {
      // Mock fallback
      console.log(`\n\n[WHATSAPP SERVICE] 📱 Mock WhatsApp to: ${phoneNumber}`);
      console.log(`[WHATSAPP SERVICE] ✉️  Message:`);
      console.log(`   "${message}"`);
      console.log(`[WHATSAPP SERVICE] ⚠️  (Real WhatsApp skipped because WHAPI_TOKEN is missing in .env)\n\n`);
      return true;
    }
  } catch (error) {
    console.error(`\n\n===========================================`);
    console.error(`[WHATSAPP SERVICE ERROR] ❌ Failed to send WhatsApp via Whapi.Cloud to ${phoneNumber}`);
    console.error(`Error Message:`, error.message);
    if (error.response) {
       console.error(`Whapi API Response:`, JSON.stringify(error.response.data, null, 2));
    }
    console.error(`===========================================\n\n`);
    return false;
  }
}

module.exports = {
  sendSMS
};
