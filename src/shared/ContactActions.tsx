import { CONTACT_EMAIL, contactClickAttrs } from './links';
import { withFrom, type Section } from './section';

/** The buttons in a landing page's Contact panel: the contact form, with the address as a fallback. */
const ContactActions = ({ location, section = 'games' }: { location: string; section?: Section }) => (
  <div className="contact-actions">
    <a className="contact-button" href={withFrom('/contact/', section)} {...contactClickAttrs(location)}>
      Send me a message
    </a>
    <a className="contact-email" href={`mailto:${CONTACT_EMAIL}`} {...contactClickAttrs(`${location}-email`)}>
      or email {CONTACT_EMAIL}
    </a>
  </div>
);

export default ContactActions;
