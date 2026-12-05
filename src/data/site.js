// Site-wide settings. Edit freely.
export const site = {
  name: 'Mina Yeh',
  nameLines: ['Mina', 'Yeh'], // how the big cover title breaks on phones
  // The cover subtitle. Every item is its own line, so you choose exactly where the breaks go (on a narrow phone
  // a long line can still wrap by itself). A single string works too.
  subtitle: ['ECE @ Cornell. Prev R&D @ MAG Manufacturing.', '[SITE IN PROGRESS...IMPORTING PROJECTS]'],
  email: 'minayeh1347@gmail.com',
  // Contact page, a wrapper around a Google Form: the visitor fills in this site's own form and the answers
  // are sent to your Google Form (and appear in its Responses tab / linked sheet). Setup, once:
  //   1. In Google Forms, make a form with three questions: Name (short answer), Email (short answer),
  //      Message (paragraph).
  //   2. Open its link ("Send" > link icon) and change the end from /viewform to /formResponse. Paste it as `url`.
  //   3. Get each question's id: three-dot menu > "Get pre-filled link", fill in each question with a
  //      sample answer, click "Get link", then read entry.NNNNNNNN for each in the link. Paste them below.
  // Until `url` is filled in, the form opens the visitor's email app instead (a mailto: link).
  contact: {
    description:
      'Send me a message! I\'d love to chat!',
    googleForm: {
      url: 'https://docs.google.com/forms/d/e/1FAIpQLSf-VJo-jCc_iLE_nYP3aHHsoN_9O6Z5f1zg_NtJFSGdu7JDPg/formResponse',
      fields: {
        email: 'entry.1840542881',
        name: 'entry.56259189',
        message: 'entry.393870343',
      },
    },
  },
  wiki: 'https://minayeh.com/wiki',
  footer: '© Mina Yeh',
  about:
    'Hello! I\'m Mina, and I\'m a very adamant proponent of exercising free will, side quests, and chasing curiosity. I\'m currently creating automatons for Cornell University Physical Intelligence, and I\'m currently obsessed with exoskeletons, synthesizers, non-linearity, Taekwondo hurricane kicks, and learning how to better build community. Contact me anywhere! I\'d always love to chat!',
    //'I believe adamantly in acting with universal human grace, exercising free will, and pursuing all the things of the universe with full-bodied curiosity. Currently leading FPGA CV and autonomy for Cornell University Physical Intelligence. Currently obsessed with exoskeletons, synthesizers, non-linearity, Taekwondo hurricane kicks, and learning how to better build community. Founding Jamboree Engineering @ Cornell for joyous, unconditionally open-access engineering.',
  links: {
    Instagram: 'https://www.instagram.com/_heiany/',
    LinkedIn: 'https://www.linkedin.com/in/mina-yeh/',
    GitHub: 'https://github.com/syntonos',
  },
};

// Menu (dropdown) and bottom-of-page links, in order.
// menu: show in the dropdown, footer: show in the bottom list.
export const nav = [
  { label: 'Contact', href: '#/contact', menu: true, footer: true },
  { label: 'Hardware', href: '#/hardware', menu: true, footer: true },
  { label: 'Software', href: '#/software', menu: true, footer: true },
  { label: 'Arts', href: '#/arts', menu: true, footer: true },
  { label: 'Awards', href: '#/awards', menu: true, footer: true },
  { label: 'Resume', href: '#/resume', menu: true, footer: false },
  { label: 'Wiki', href: site.wiki, external: true, menu: true, footer: true },
];
