/**
 * Simple Bytes — Contact form Worker (`simplebytes-contact`)
 *
 * Receives contact / purchase submissions from https://simplebytes.com, validates
 * them, verifies the Cloudflare Turnstile token, and sends two transactional emails
 * via MailLayer (https://mail.simplebytes.com):
 *   1. a confirmation to the person who submitted the form
 *   2. an admin notification to ADMIN_EMAIL, with reply-to set to the submitter
 *
 * Environment
 *   TURNSTILE_SECRET_KEY      (secret) Cloudflare Turnstile secret key
 *   ADMIN_TEMPLATE_ID         (secret) MailLayer transactional key for the admin email
 *   CONFIRMATION_TEMPLATE_ID  (secret) MailLayer transactional key for the confirmation email
 *   ADMIN_EMAIL               (var)    where admin notifications are delivered
 *   FROM_EMAIL                (var)    sender identity used by the MailLayer template
 *
 * NOTE: recovered from the deployed worker and committed here. Keep PROJECT_LABELS
 * and TOPIC_LABELS in sync with the Project/Topic dropdowns on src/pages/contact.astro.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://simplebytes.com',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const PROJECT_LABELS = {
  general: 'General Inquiry',
  'domain-details': 'Domain Details',
  iconbuddy: 'IconBuddy',
  doodlify: 'Doodlify',
  easychef: 'EasyChef.ai',
  'migraine-manager': 'Migraine Manager',
  mailsupport: 'MailSupport',
  hypertxt: 'HyperTxt.ai',
  'recommended-by': 'recommended.by',
  launchpage: 'LaunchPage.xyz',
  'og-image-tester': 'OG Image Tester',
  drlauncher: 'DR Launcher',
  'dr-tracker': 'DR Tracker',
  'qr-code-generator': 'QR Code Generator',
};

const TOPIC_LABELS = {
  support: 'Support',
  purchase: 'Purchase',
  information: 'Information',
  gdpr: 'GDPR Request',
  partnership: 'Partnership',
  bug: 'Bug Report',
  other: 'Other',
};

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }
    if (request.method !== 'POST') {
      return jsonResponse({ success: false, message: 'Method not allowed' }, 405);
    }

    try {
      const data = await request.json();
      const { name, email, project, topic, message, website, turnstileToken } = data;

      // Honeypot: silently accept bots without sending anything.
      if (website && website.trim() !== '') {
        return jsonResponse({ success: true });
      }

      if (!name || !email || !project || !topic || !message) {
        return jsonResponse({ success: false, message: 'All fields are required' }, 400);
      }
      if (!isValidEmail(email)) {
        return jsonResponse({ success: false, message: 'Invalid email address' }, 400);
      }

      const turnstileValid = await verifyTurnstile(turnstileToken, env.TURNSTILE_SECRET_KEY);
      if (!turnstileValid) {
        return jsonResponse({ success: false, message: 'Security verification failed. Please try again.' }, 400);
      }

      const projectLabel = PROJECT_LABELS[project] || project;
      const topicLabel = TOPIC_LABELS[topic] || topic;

      // Persist a durable record before sending, so a lead is never lost even
      // if email delivery fails. Storage problems must not break the response.
      await storeSubmission(env, request, {
        name,
        email,
        project,
        projectLabel,
        topic,
        topicLabel,
        message,
      });

      // Confirmation to the submitter.
      await sendEmail(env, {
        to: email,
        templateId: env.CONFIRMATION_TEMPLATE_ID,
        variables: { name, email, project: projectLabel, topic: topicLabel, message },
      });

      // Notification to the admin inbox, reply-to the submitter.
      await sendEmail(env, {
        to: env.ADMIN_EMAIL || 'hello@simplebytes.com',
        replyTo: email,
        templateId: env.ADMIN_TEMPLATE_ID,
        variables: { name, email, project: projectLabel, topic: topicLabel, message },
      });

      return jsonResponse({ success: true });
    } catch (error) {
      console.error('Error processing contact form:', error);
      return jsonResponse({ success: false, message: 'An error occurred. Please try again.' }, 500);
    }
  },
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function storeSubmission(env, request, fields) {
  if (!env.SUBMISSIONS) return;
  try {
    const submittedAt = new Date().toISOString();
    // Sortable key: newest entries sort last by timestamp, unique by UUID.
    const key = `submission:${Date.now()}:${crypto.randomUUID()}`;
    const record = {
      ...fields,
      submittedAt,
      ip: request.headers.get('CF-Connecting-IP'),
      country: request.cf && request.cf.country,
      userAgent: request.headers.get('User-Agent'),
    };
    await env.SUBMISSIONS.put(key, JSON.stringify(record), {
      // Lightweight fields so `kv key list` is useful without reading each value.
      metadata: {
        email: fields.email,
        project: fields.projectLabel,
        topic: fields.topicLabel,
        submittedAt,
      },
    });
  } catch (error) {
    console.error('Failed to store submission:', error);
  }
}

async function verifyTurnstile(token, secretKey) {
  if (!token || !secretKey) return false;
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret: secretKey, response: token }),
  });
  const result = await response.json();
  return result.success === true;
}

async function sendEmail(env, { to, replyTo, templateId, variables }) {
  const response = await fetch('https://mail.simplebytes.com/api/transactional/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey: templateId, to, replyTo, variables }),
  });
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`MailLayer error: ${error}`);
  }
  return response.json();
}
