require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_ORIGINS = [
  'https://drainsquadplumbing.ca',
  'https://www.drainsquadplumbing.ca',
];
const LOCALHOST_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.use(
  cors({
    origin(origin, cb) {
      // No Origin header = same-origin request or server-to-server: allow.
      if (!origin || ALLOWED_ORIGINS.includes(origin) || LOCALHOST_RE.test(origin)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    methods: ['POST', 'OPTIONS'],
  })
);
app.use(express.json({ limit: '20kb' }));

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false, // STARTTLS on 587
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_KEY },
});

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Strip CR/LF to prevent header injection in subject.
const oneLine = (value, max = 120) => String(value ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post('/api/send-email', async (req, res) => {
  const body = req.body || {};
  const name = oneLine(body.name);
  const phone = oneLine(body.phone, 40);
  const email = oneLine(body.email, 160);
  const service = oneLine(body.service) || 'General Inquiry';
  const message = String(body.message ?? '').trim().slice(0, 5000) || 'No additional details provided.';
  const pageUrl = oneLine(body.pageUrl, 500);
  const submittedAt = oneLine(body.submittedAt, 40);

  if (!name || !phone || !email) {
    return res.status(400).json({ ok: false, error: 'Name, phone and email are required.' });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ ok: false, error: 'Invalid email address.' });
  }

  const telHref = 'tel:' + phone.replace(/[^\d+]/g, '');
  const when = submittedAt ? new Date(submittedAt) : new Date();
  const whenText = isNaN(when) ? submittedAt : when.toLocaleString('en-CA', { timeZone: 'America/Toronto', timeZoneName: 'short' });
  const safePageUrl = /^https?:\/\//i.test(pageUrl) ? pageUrl : '';

  const row = (label, valueHtml) =>
    `<tr><td style="padding:8px 12px;font-weight:600;color:#0B2A5B;white-space:nowrap;vertical-align:top">${label}</td>` +
    `<td style="padding:8px 12px">${valueHtml}</td></tr>`;

  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#1a1a1a;max-width:600px">` +
    `<h2 style="margin:0 0 12px;color:#0B2A5B">New service request</h2>` +
    `<table style="border-collapse:collapse;width:100%;border:1px solid #dde3ec">` +
    row('Name', escapeHtml(name)) +
    row('Phone', `<a href="${escapeHtml(telHref)}">${escapeHtml(phone)}</a>`) +
    row('Email', `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`) +
    row('Service', escapeHtml(service)) +
    row('Details', escapeHtml(message).replace(/\n/g, '<br>')) +
    (safePageUrl ? row('Page', `<a href="${escapeHtml(safePageUrl)}">${escapeHtml(safePageUrl)}</a>`) : '') +
    row('Submitted', escapeHtml(whenText)) +
    `</table></div>`;

  const text =
    `New service request\n\nName: ${name}\nPhone: ${phone}\nEmail: ${email}\nService: ${service}\n` +
    `Details: ${message}\nPage: ${safePageUrl}\nSubmitted: ${whenText}\n`;

  try {
    await transporter.sendMail({
      from: '"Drain Squad Plumbing" <info@drainsquadplumbing.ca>',
      to: 'info@drainsquadplumbing.ca',
      replyTo: email,
      subject: `New Service Request: ${service} — ${name}`,
      text,
      html,
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Email send failed:', err.message);
    return res.status(500).json({ ok: false, error: 'Failed to send email.' });
  }
});

// Static site. Block server/config files so they can never be downloaded.
const BLOCKED = /^\/(server\.js|package(-lock)?\.json|node_modules|source|tools|\.vscode|README\.md|\.htaccess)(\/|$)/i;
app.use((req, res, next) => (BLOCKED.test(req.path) ? res.status(404).end() : next()));
app.use(express.static(__dirname, { dotfiles: 'ignore', extensions: ['html'] }));
app.use((req, res) => res.status(404).sendFile(path.join(__dirname, '404.html')));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
