import type { SampleRequest } from '../types/brief.ts';

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'bakery-website',
    title: 'Local Bakery Website',
    context: 'WhatsApp message · No budget or deadline',
    imageUrl: '/src/assets/images/sample_bakery_owner_1797938053805.jpg',
    imageAlt: 'Artisan neighborhood bakery counter displaying handcrafted custom cakes in bright morning sunlight',
    imagePosition: 'object-center',
    clientMessage:
      'Hi! We need a modern and clean website for our local bakery quickly. It should be simple, mobile-responsive, and user friendly so local customers can browse our menu, see photos of custom cakes, and send inquiries using a contact form or WhatsApp button. We already have a logo and some cake photos, maybe we can add online payments later if needed.',
    expectedHighlights: {
      confirmed: [
        'Website build with digital menu and photo gallery',
        'Mobile-responsive layout',
        'Contact form and WhatsApp button',
        'Client already has a logo and some cake photos',
      ],
      unclear: [
        'Vague terms: "modern", "clean", "quickly", "simple", "user friendly"',
        'Tentative scope: "maybe we can add online payments later"',
      ],
      missing: [
        'Target launch date / deadline — To be confirmed',
        'Budget range — To be confirmed',
        'Exact page count — To be confirmed',
        'Final copywriting & domain/hosting ownership — To be confirmed',
      ],
    },
  },
  {
    id: 'dental-clinic',
    title: 'Dental Clinic Booking Site',
    context: 'Email inquiry · Budget & date stated',
    imageUrl: '/src/assets/images/sample_dental_clinic_1797938052149.jpg',
    imageAlt: 'Modern sunlit family dental clinic reception desk with warm wood and calm teal finishes',
    imagePosition: 'object-center',
    clientMessage:
      'Hello, we run a family dental clinic and want a 5-page website with appointment booking, Google Maps location, and patient reviews. It needs to look professional and fast for patients on mobile. Our budget is around ₹35,000 and we would like to launch by May 15, 2026. Please include email reminders for booked appointments and make it easy for our receptionist to update doctor timings.',
    expectedHighlights: {
      confirmed: [
        '5-page website with appointment booking',
        'Google Maps location and patient reviews',
        'Budget stated: ₹35,000',
        'Deadline stated: by May 15, 2026',
        'Email reminders for appointments',
      ],
      unclear: [
        'Vague terms: "professional", "fast", "easy"',
        'Admin/CMS scope implied by "update doctor timings"',
      ],
      missing: [
        'Exact list of all 5 pages — To be confirmed',
        'Content & photo ownership — To be confirmed',
        'Domain, hosting & email service provider — To be confirmed',
        'Revision limit & approval contact — To be confirmed',
      ],
    },
  },
  {
    id: 'hinglish-startup',
    title: 'Startup Landing Page (Hinglish)',
    context: 'Chat message · Mixed English-Hindi',
    imageUrl: '/src/assets/images/sample_startup_team_1797938053871.jpg',
    imageAlt: 'Two young Indian college startup founders reviewing product sketches and a laptop in a bright workspace',
    imagePosition: 'object-[25%_center]',
    clientMessage:
      'Bhai ek simple landing page chahiye hamare college startup ke liye, jaldi launch karna hai ASAP. Look Stripe jaisa modern aur clean hona chahiye with waitlist signup form, testimonials, and FAQ section. Budget sasta rakho yaar, not too expensive, and maybe Hindi + English dono languages me content chahiye. Baaki details call pe discuss karenge.',
    expectedHighlights: {
      confirmed: [
        'Landing page requested',
        'Waitlist signup form and testimonials',
        'Dual language mention (Hindi + English)',
      ],
      unclear: [
        'Vague terms: "simple", "jaldi", "ASAP", "modern", "clean", "sasta", "not too expensive"',
        'Reference comparison: "Stripe jaisa"',
        'Tentative scope: "maybe Hindi + English"',
      ],
      missing: [
        'Concrete launch date — To be confirmed',
        'Actual budget number — To be confirmed',
        'Who writes copy, FAQ & translations — To be confirmed',
        'Domain & hosting setup — To be confirmed',
      ],
    },
  },
];
