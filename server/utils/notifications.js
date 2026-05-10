const https = require('https');
const querystring = require('querystring');

const requestJson = ({ hostname, path, method = 'POST', headers = {}, body }) => new Promise((resolve, reject) => {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  const req = https.request({
    hostname,
    path,
    method,
    headers: {
      'Content-Length': Buffer.byteLength(payload),
      ...headers,
    },
  }, (res) => {
    let data = '';
    res.on('data', chunk => { data += chunk; });
    res.on('end', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) return resolve(data);
      reject(new Error(`Notification request failed (${res.statusCode}): ${data}`));
    });
  });

  req.on('error', reject);
  req.write(payload);
  req.end();
});

const formatAppointmentMessage = ({ appointment, patient, doctor, action }) => {
  const statusText = {
    requested: 'Your appointment request has been sent to the doctor.',
    accepted: 'Your appointment has been accepted by the doctor.',
    cancelled: 'Your appointment has been cancelled by the doctor.',
    completed: 'Your appointment has been marked completed.',
  }[action] || 'Your appointment status has changed.';

  return {
    subject: `MediBook appointment ${action}`,
    text: [
      `Hello ${patient.name},`,
      '',
      statusText,
      `Doctor: Dr. ${doctor.name}`,
      `Date: ${appointment.date}`,
      `Time: ${appointment.time}`,
      '',
      'Thank you,',
      'MediBook',
    ].join('\n'),
  };
};

const sendEmail = async ({ to, subject, text }) => {
  const apiKey = process.env.SENDGRID_API_KEY;
  const from = process.env.SENDGRID_FROM_EMAIL;

  if (!to || !apiKey || !from) {
    console.log(`[notification:email] ${to || 'missing email'} | ${subject}\n${text}`);
    return;
  }

  await requestJson({
    hostname: 'api.sendgrid.com',
    path: '/v3/mail/send',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: {
      personalizations: [{ to: [{ email: to }] }],
      from: { email: from, name: 'MediBook' },
      subject,
      content: [{ type: 'text/plain', value: text }],
    },
  });
};

const sendSms = async ({ to, text }) => {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!to || !sid || !token || !from) {
    console.log(`[notification:sms] ${to || 'missing phone'} | ${text}`);
    return;
  }

  const body = querystring.stringify({ To: to, From: from, Body: text });
  await requestJson({
    hostname: 'api.twilio.com',
    path: `/2010-04-01/Accounts/${sid}/Messages.json`,
    headers: {
      Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
};

const notifyPatient = async ({ appointment, patient, doctor, action }) => {
  const message = formatAppointmentMessage({ appointment, patient, doctor, action });
  const smsText = `${message.subject}: Dr. ${doctor.name}, ${appointment.date} at ${appointment.time}.`;

  const results = await Promise.allSettled([
    sendEmail({ to: patient.email, subject: message.subject, text: message.text }),
    sendSms({ to: patient.phone, text: smsText }),
  ]);

  results.forEach(result => {
    if (result.status === 'rejected') console.error(result.reason.message);
  });
};

module.exports = { notifyPatient };
