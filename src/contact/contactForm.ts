import { CONTACT_EMAIL } from '../shared/links';

/**
 * The server script that emails the message (public/contact.php, run by PHP on the
 * web host). The address it sends to lives only in that script.
 */
export const CONTACT_ENDPOINT = '/contact.php';

/** Longest message the script accepts; the textarea stops there. */
export const MAX_MESSAGE = 5000;

/** A mailto: link holding the visitor's message, for when the form can't send it. */
export function mailtoFor(name: string, message: string): string {
  const subject = name ? `Message from ${name}` : "Message from Lyman's Logic Games";
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

