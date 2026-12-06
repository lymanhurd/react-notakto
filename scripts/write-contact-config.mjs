// Writes dist/contact-config.php, the contact form's SMTP settings, from environment
// variables set by the deploy workflow. Run after `npm run build`.
// SMTP_PASSWORD is required; SMTP_USER, SMTP_HOST and SMTP_PORT have defaults.
import { writeFileSync } from 'node:fs';

const env = process.env;
if (!env.SMTP_PASSWORD) {
  console.log('No SMTP password: the contact form will use PHP mail().');
  process.exit(0);
}

/** A PHP single-quoted string literal. */
const php = value => `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

const port = Number(env.SMTP_PORT || 465);
const config = {
  host: env.SMTP_HOST || 'smtp.titan.email',
  port,
  secure: port === 465 ? 'ssl' : 'tls',
  username: env.SMTP_USER || 'lyman@lymanslogicgames.com',
  password: env.SMTP_PASSWORD,
};

const out = env.CONTACT_CONFIG_PATH || 'dist/contact-config.php';
const lines = Object.entries(config).map(([k, v]) => `  '${k}' => ${typeof v === 'number' ? v : php(v)},`);
writeFileSync(out, [
  '<?php',
  '// Contact form SMTP settings, written at deploy time. A direct request gets a 404.',
  "if (!defined('LLG_CONTACT')) { http_response_code(404); exit; }",
  'return [',
  ...lines,
  '];',
  '',
].join('\n'));
console.log(`Wrote ${out} for ${config.username} via ${config.host}:${port}`);
