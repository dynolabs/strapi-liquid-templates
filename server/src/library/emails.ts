import type { TLibraryEmail } from '../extensions/types';

const strong = (text: string) => `<strong style="font-weight: 600">${text}</strong>`;

/**
 * The emails of the template library, in every design. Confirm your email and
 * Reset password use only the variables users-permissions passes (URL, CODE,
 * TOKEN, USER), with no filters, so they also work as its built-in emails.
 */
export const LIBRARY_EMAILS: TLibraryEmail[] = [
  // Account
  {
    id: 'welcome',
    name: 'Welcome',
    description: 'Greets a new user and points to three first steps.',
    category: 'account',
    subject: 'Welcome to {{ BRAND.name }}, {{ user.firstName }}',
    preheader: 'Your account is ready. Here is how to get started.',
    hero: {
      label: 'Welcome',
      tone: 'brand',
      title: 'Welcome to {{ BRAND.name }}, {{ user.firstName }}',
      intro: "Your account is ready. Here's what most people do in their first ten minutes.",
    },
    blocks: [
      {
        type: 'steps',
        items: [
          {
            title: 'Complete your profile',
            text: 'Add your name and photo so your team knows who you are.',
          },
          {
            title: 'Invite your team',
            text: 'Work together from day one. Roles can be changed at any time.',
          },
          { title: 'Read the quick-start guide', text: 'Learn the basics in about five minutes.' },
        ],
      },
      { type: 'button', label: 'Open your dashboard', url: '{{ dashboardUrl }}' },
      {
        type: 'text',
        small: true,
        text: 'Need a hand? Just reply to this email. A real person reads every message.',
      },
    ],
    footerNote: "You're receiving this email because you created an account with {{ BRAND.name }}.",
    sampleData: {
      user: { firstName: 'Alex', email: 'alex@example.com' },
      dashboardUrl: 'https://example.com/dashboard',
    },
  },
  {
    id: 'confirm-email',
    name: 'Confirm your email',
    description: 'Asks a new user to confirm their email address.',
    category: 'account',
    coreTemplate: 'email_confirmation',
    subject: 'Confirm your email address',
    preheader: 'One more step to finish setting up your account.',
    hero: {
      label: 'One more step',
      tone: 'brand',
      title: 'Confirm your email address',
      intro: `Hi {{ USER.username }}, please confirm that ${strong('{{ USER.email }}')} is your email address. This keeps your account secure and makes sure you receive important updates.`,
    },
    blocks: [
      { type: 'button', label: 'Confirm email address', url: '{{ URL }}?confirmation={{ CODE }}' },
      { type: 'text', small: true, text: 'This link expires in 24 hours.' },
      { type: 'divider' },
      { type: 'link', url: '{{ URL }}?confirmation={{ CODE }}' },
    ],
    footerNote:
      "If you didn't create an account with {{ BRAND.name }}, you can safely ignore this email.",
    sampleData: {
      URL: 'https://example.com/api/auth/email-confirmation',
      CODE: '8f2c1d6e9a',
      USER: { username: 'Alex', email: 'alex@example.com' },
    },
  },
  {
    id: 'reset-password',
    name: 'Reset password',
    description: 'Sends a link to choose a new password.',
    category: 'account',
    coreTemplate: 'reset_password',
    subject: 'Reset your password',
    preheader: 'We received a request to reset your password.',
    hero: {
      label: 'Password reset',
      tone: 'brand',
      title: 'Reset your password',
      intro:
        'Hi {{ USER.username }}, we received a request to reset the password for your {{ BRAND.name }} account. Use the button below to choose a new one.',
    },
    blocks: [
      { type: 'button', label: 'Reset password', url: '{{ URL }}?code={{ TOKEN }}' },
      {
        type: 'text',
        small: true,
        text: "Didn't request this? You can ignore this email. Your password won't change.",
      },
      { type: 'divider' },
      { type: 'link', url: '{{ URL }}?code={{ TOKEN }}' },
    ],
    footerNote: 'This email was sent to {{ USER.email }} because a password reset was requested.',
    sampleData: {
      URL: 'https://example.com/reset-password',
      TOKEN: '4b7e90c2f1',
      USER: { username: 'Alex', email: 'alex@example.com' },
    },
  },
  {
    id: 'sign-in-code',
    name: 'Sign-in code',
    description: 'A one-time code, with an optional sign-in link.',
    category: 'account',
    subject: 'Your {{ BRAND.name }} sign-in code is {{ code }}',
    preheader: 'The code expires in {{ expiresInMinutes }} minutes.',
    hero: {
      label: 'Sign in',
      tone: 'brand',
      title: 'Your sign-in code',
      intro: `Enter this code to sign in as ${strong('{{ email }}')}.`,
    },
    blocks: [
      { type: 'code', value: '{{ code }}', caption: 'Expires in {{ expiresInMinutes }} minutes' },
      {
        type: 'text',
        if: 'signInUrl != blank',
        text: 'You can also sign in with a one-time link:',
      },
      {
        type: 'button',
        if: 'signInUrl != blank',
        secondary: true,
        label: 'Sign in with a link',
        url: '{{ signInUrl }}',
      },
      {
        type: 'text',
        small: true,
        text: "Didn't try to sign in? Someone may have typed your email address by mistake. Nobody can sign in without this code, so you can ignore this email.",
      },
    ],
    footerNote:
      'For your security, never share this code. {{ BRAND.name }} will never ask you for it.',
    sampleData: {
      email: 'alex@example.com',
      code: '482915',
      expiresInMinutes: 10,
      signInUrl: 'https://example.com/sign-in?token=c1d4e7',
    },
  },
  {
    id: 'team-invite',
    name: 'Team invite',
    description: 'Invites someone to join a team or workspace.',
    category: 'account',
    subject: '{{ inviter.name }} invited you to join {{ team.name }}',
    preheader: 'Accept the invitation to start working together.',
    hero: {
      label: 'Invitation',
      tone: 'brand',
      title: '{{ inviter.name }} invited you to join {{ team.name }}',
      intro: 'You will work with {{ team.memberCount }} people on {{ BRAND.name }}.',
    },
    blocks: [
      {
        type: 'text',
        text: `${strong('{{ inviter.name }}')} ({{ inviter.email }}) invited you to the ${strong('{{ team.name }}')} workspace as {{ role }}.`,
      },
      { type: 'button', label: 'Accept invitation', url: '{{ inviteUrl }}' },
      { type: 'text', small: true, text: 'This invitation expires on {{ expiresOn }}.' },
      { type: 'divider' },
      { type: 'link', url: '{{ inviteUrl }}' },
    ],
    footerNote: "If you weren't expecting this invitation, you can ignore this email.",
    sampleData: {
      inviter: { name: 'Sam Lee', email: 'sam@example.com' },
      team: { name: 'Northwind Design', memberCount: 8 },
      role: 'an editor',
      inviteUrl: 'https://example.com/invite/7d3f21',
      expiresOn: '24 December 2026',
    },
  },
  {
    id: 'new-sign-in',
    name: 'New sign-in alert',
    description: 'Tells a user about a sign-in from a new device.',
    category: 'account',
    subject: 'New sign-in to your {{ BRAND.name }} account',
    preheader: 'We noticed a sign-in from {{ signIn.device }} in {{ signIn.location }}.',
    hero: {
      label: 'Security alert',
      tone: 'warning',
      title: 'New sign-in to your account',
      intro: `We noticed a new sign-in to ${strong('{{ user.email }}')}. Here are the details:`,
    },
    blocks: [
      {
        type: 'details',
        rows: [
          ['Time', '{{ signIn.time }}'],
          ['Device', '{{ signIn.device }}'],
          ['Location', '{{ signIn.location }}'],
          ['IP address', '{{ signIn.ip }}'],
        ],
      },
      {
        type: 'text',
        text: "If this was you, you don't need to do anything. If it wasn't, change your password and sign out of other devices.",
      },
      { type: 'button', label: 'Secure your account', url: '{{ secureUrl }}' },
    ],
    footerNote: 'We send this email to protect your account. It was sent to {{ user.email }}.',
    sampleData: {
      user: { email: 'alex@example.com' },
      signIn: {
        time: '17 December 2026, 10:12 CET',
        device: 'Chrome on macOS',
        location: 'Example City',
        ip: '203.0.113.24',
      },
      secureUrl: 'https://example.com/account/security',
    },
  },
  {
    id: 'password-changed',
    name: 'Password changed',
    description: 'Confirms a password change, with a way back if it was not the user.',
    category: 'account',
    subject: 'Your {{ BRAND.name }} password was changed',
    preheader: 'If you made this change, there is nothing else to do.',
    hero: {
      label: 'Security',
      tone: 'success',
      title: 'Your password was changed',
      intro: `Hi {{ user.firstName }}, the password for ${strong('{{ user.email }}')} was just changed. If you made this change, there is nothing else to do.`,
    },
    blocks: [
      {
        type: 'details',
        rows: [
          ['Time', '{{ changedAt }}'],
          ['Device', '{{ device }}'],
        ],
      },
      {
        type: 'text',
        small: true,
        text: "Didn't change your password? Reset it now to keep your account safe.",
      },
      { type: 'button', secondary: true, label: 'Reset your password', url: '{{ resetUrl }}' },
    ],
    footerNote: 'We send this email to protect your account.',
    sampleData: {
      user: { firstName: 'Alex', email: 'alex@example.com' },
      changedAt: '17 December 2026, 10:12 CET',
      device: 'Safari on iPhone',
      resetUrl: 'https://example.com/forgot-password',
    },
  },

  // Orders
  {
    id: 'order-confirmation',
    name: 'Order confirmation',
    description: 'A receipt with the items, totals, payment and delivery details.',
    category: 'orders',
    subject: 'Your {{ BRAND.name }} order {{ order.number }}',
    preheader: 'Receipt for {{ order.total }} · arriving {{ order.delivery }}.',
    hero: {
      label: 'Order confirmed',
      tone: 'success',
      title: 'Thanks for your order, {{ customer.firstName }}',
      figure: { value: '{{ order.total }}', caption: 'Paid on {{ order.date }}' },
    },
    blocks: [
      { type: 'items', list: 'order.items' },
      { type: 'totals', list: 'order.totals' },
      {
        type: 'details',
        rows: [
          ['Order number', '{{ order.number }}'],
          ['Payment', '{{ order.paymentMethod }}'],
          ['Delivery', '{{ order.delivery }}'],
          ['Ship to', '{{ order.shipTo }}'],
        ],
      },
      { type: 'button', label: 'View your order', url: '{{ order.url }}' },
    ],
    footerNote: 'Questions about your order? Reply to this email and we will help.',
    sampleData: {
      customer: { firstName: 'Alex' },
      order: {
        number: 'EX-20418',
        date: '17 December 2026',
        total: '€116.90',
        paymentMethod: 'Visa ending in 4242',
        delivery: 'Standard · 2–3 business days',
        shipTo: 'Alex Morgan, Example City',
        url: 'https://example.com/orders/EX-20418',
        items: [
          { name: 'Canvas tote bag', details: 'Natural · Qty 1', price: '€38.00' },
          { name: 'Ceramic mug', details: 'Slate · Qty 2', price: '€44.00' },
          { name: 'Dotted notebook', details: 'A5 · Qty 1', price: '€30.00' },
        ],
        totals: [
          { label: 'Subtotal', value: '€112.00' },
          { label: 'Shipping', value: '€4.90' },
          { label: 'Includes VAT (19%)', value: '€18.66' },
          { label: 'Total paid', value: '€116.90' },
        ],
      },
    },
  },
  {
    id: 'shipping-update',
    name: 'Shipping update',
    description: 'Delivery progress, the tracking number and what is in the parcel.',
    category: 'orders',
    subject: 'Your order {{ shipment.orderNumber }} is on its way',
    preheader: 'Estimated delivery: {{ shipment.estimatedDelivery }}.',
    hero: {
      label: 'Shipping update',
      tone: 'brand',
      title: 'Your order is on its way',
      intro: `Estimated delivery: ${strong('{{ shipment.estimatedDelivery }}')}`,
    },
    blocks: [
      { type: 'tracker', list: 'shipment.steps' },
      {
        type: 'reference',
        label: 'Tracking number',
        value: '{{ shipment.trackingNumber }}',
        caption: '{{ shipment.carrier }}',
      },
      { type: 'button', label: 'Track your package', url: '{{ shipment.trackingUrl }}' },
      { type: 'items', list: 'shipment.items', title: 'In this shipment' },
      { type: 'text', small: true, text: 'Delivering to {{ shipment.address }}' },
    ],
    footerNote: 'Something not right with your order? Reply to this email and we will sort it out.',
    sampleData: {
      shipment: {
        orderNumber: 'EX-20418',
        estimatedDelivery: 'Friday, 20 December',
        trackingNumber: 'EXP 7741 0293 18',
        carrier: 'Example Post · Standard',
        trackingUrl: 'https://example.com/track/EXP774102931',
        address: 'Alex Morgan, 45 Sample Road, Example City 10115',
        steps: [
          { label: 'Ordered', date: '17 Dec', done: true },
          { label: 'Shipped', date: '18 Dec', done: true },
          { label: 'Out for delivery', done: false },
          { label: 'Delivered', done: false },
        ],
        items: [
          { name: 'Canvas tote bag', details: 'Natural', price: '× 1' },
          { name: 'Ceramic mug', details: 'Slate', price: '× 2' },
          { name: 'Dotted notebook', details: 'A5', price: '× 1' },
        ],
      },
    },
  },
  {
    id: 'refund-issued',
    name: 'Refund issued',
    description: 'Confirms a refund and when the money arrives.',
    category: 'orders',
    subject: 'Your refund of {{ refund.amount }} is on its way',
    preheader: 'We have refunded {{ refund.amount }} for order {{ refund.orderNumber }}.',
    hero: {
      label: 'Refund issued',
      tone: 'success',
      title: 'We have refunded your money',
      figure: { value: '{{ refund.amount }}', caption: 'To {{ refund.paymentMethod }}' },
    },
    blocks: [
      {
        type: 'text',
        text: 'Hi {{ customer.firstName }}, your refund for order {{ refund.orderNumber }} has been processed. Here are the details.',
      },
      {
        type: 'details',
        rows: [
          ['Order', '{{ refund.orderNumber }}'],
          ['Refunded to', '{{ refund.paymentMethod }}'],
          ['Date', '{{ refund.date }}'],
          ['Reason', '{{ refund.reason }}'],
        ],
      },
      {
        type: 'text',
        small: true,
        text: 'Refunds usually appear on your statement within 5 to 10 business days, depending on your bank.',
      },
    ],
    footerNote: 'Questions about this refund? Reply to this email.',
    sampleData: {
      customer: { firstName: 'Alex' },
      refund: {
        orderNumber: 'EX-20418',
        amount: '€38.00',
        paymentMethod: 'Visa ending in 4242',
        date: '19 December 2026',
        reason: 'Returned item: Canvas tote bag',
      },
    },
  },

  // Billing
  {
    id: 'payment-failed',
    name: 'Payment failed',
    description: 'A calm notice with the amount due and the date the plan pauses.',
    category: 'billing',
    subject: "Action required: we couldn't process your payment",
    preheader:
      'Update your payment method by {{ billing.pausesOn }} to keep your {{ billing.plan }} plan.',
    hero: {
      label: 'Payment failed',
      tone: 'danger',
      title: "We couldn't process your payment",
      intro: `Hi {{ customer.firstName }}, we tried to renew your ${strong('{{ billing.plan }} plan')}, but the payment was declined. Your account is still active, and nothing has changed for your team yet.`,
    },
    blocks: [
      {
        type: 'details',
        rows: [
          ['Plan', '{{ billing.plan }} · {{ billing.interval }}'],
          ['Amount due', '{{ billing.amount }}'],
          ['Payment method', '{{ billing.paymentMethod }}'],
          ['Next attempt', '{{ billing.nextAttempt }}'],
          ['Plan paused after', '{{ billing.pausesOn }}'],
        ],
      },
      { type: 'button', label: 'Update payment method', url: '{{ billing.updateUrl }}' },
      {
        type: 'note',
        title: 'Why payments are declined',
        text: 'The card has expired or been replaced, your bank blocked an online or international payment, or the card has reached its limit.',
      },
    ],
    footerNote:
      'Need an invoice or another way to pay? Reply to this email and our billing team will help.',
    sampleData: {
      customer: { firstName: 'Alex' },
      billing: {
        plan: 'Team',
        interval: 'billed yearly',
        amount: '€480.00',
        paymentMethod: 'Visa ending in 4242',
        nextAttempt: '20 December 2026',
        pausesOn: '24 December 2026',
        updateUrl: 'https://example.com/billing',
      },
    },
  },
  {
    id: 'invoice',
    name: 'Invoice',
    description: 'A subscription receipt with line items and a PDF link.',
    category: 'billing',
    subject: 'Your {{ BRAND.name }} receipt [{{ invoice.number }}]',
    preheader: 'Receipt for {{ invoice.total }}, paid on {{ invoice.date }}.',
    hero: {
      label: 'Receipt',
      tone: 'neutral',
      title: 'Thanks for your payment',
      figure: { value: '{{ invoice.total }}', caption: 'Paid on {{ invoice.date }}' },
    },
    blocks: [
      {
        type: 'details',
        rows: [
          ['Invoice number', '{{ invoice.number }}'],
          ['Payment method', '{{ invoice.paymentMethod }}'],
          ['Billing period', '{{ invoice.period }}'],
          ['Billed to', '{{ invoice.billedTo }}'],
        ],
      },
      { type: 'items', list: 'invoice.items', title: 'Details' },
      { type: 'totals', list: 'invoice.totals' },
      {
        type: 'button',
        if: 'invoice.pdfUrl != blank',
        secondary: true,
        label: 'Download invoice (PDF)',
        url: '{{ invoice.pdfUrl }}',
      },
    ],
    footerNote: 'Keep this email for your records.',
    sampleData: {
      invoice: {
        number: 'INV-2026-0412',
        date: '17 December 2026',
        total: '€571.20',
        paymentMethod: 'Visa ending in 4242',
        period: '17 Dec 2026 – 16 Dec 2027',
        billedTo: 'Northwind Studio',
        pdfUrl: 'https://example.com/invoices/INV-2026-0412.pdf',
        items: [{ name: 'Team plan', details: '5 seats · yearly', price: '€480.00' }],
        totals: [
          { label: 'Subtotal', value: '€480.00' },
          { label: 'VAT (19%)', value: '€91.20' },
          { label: 'Total paid', value: '€571.20' },
        ],
      },
    },
  },
  {
    id: 'trial-ending',
    name: 'Trial ending',
    description: 'Reminds a user their trial ends, with what they keep by upgrading.',
    category: 'billing',
    subject: 'Your {{ BRAND.name }} trial ends in {{ trial.daysLeft }} days',
    preheader: 'Choose a plan before {{ trial.endsOn }} to keep everything you set up.',
    hero: {
      label: 'Your trial',
      tone: 'warning',
      title: 'Your trial ends in {{ trial.daysLeft }} days',
      intro: 'On {{ trial.endsOn }} your workspace moves to the free plan.',
    },
    blocks: [
      {
        type: 'text',
        text: 'Hi {{ user.firstName }}, thanks for trying {{ BRAND.name }}. Choose a plan before your trial ends to keep:',
      },
      { type: 'checklist', list: 'trial.features' },
      { type: 'button', label: 'Choose a plan', url: '{{ trial.upgradeUrl }}' },
      {
        type: 'text',
        small: true,
        text: 'Questions about pricing? Reply to this email and we will help you pick the right plan.',
      },
    ],
    footerNote: "You're receiving this because you started a free trial.",
    sampleData: {
      user: { firstName: 'Alex' },
      trial: {
        daysLeft: 3,
        endsOn: '20 December 2026',
        upgradeUrl: 'https://example.com/billing/plans',
        features: [
          'Unlimited projects and members',
          'Version history for 180 days',
          'Priority email support',
        ],
      },
    },
  },

  // Bookings
  {
    id: 'booking-confirmation',
    name: 'Booking confirmation',
    description: 'Confirms an appointment or reservation, with calendar and reschedule links.',
    category: 'bookings',
    subject: 'Confirmed: {{ booking.service }} on {{ booking.date }}',
    preheader: '{{ booking.date }} at {{ booking.time }} · {{ booking.location }}.',
    hero: {
      label: 'Booking confirmed',
      tone: 'success',
      title: '{{ booking.service }}',
      intro: '{{ booking.date }} · {{ booking.time }}',
    },
    blocks: [
      {
        type: 'text',
        text: "Hi {{ customer.firstName }}, you're booked in. Here are the details:",
      },
      {
        type: 'details',
        rows: [
          ['Date', '{{ booking.date }}'],
          ['Time', '{{ booking.time }}'],
          ['Duration', '{{ booking.duration }}'],
          ['With', '{{ booking.with }}'],
          ['Location', '{{ booking.location }}'],
          ['Price', '{{ booking.price }}'],
        ],
      },
      {
        type: 'reference',
        label: 'Booking reference',
        value: '{{ booking.reference }}',
        caption: 'Show this when you arrive',
      },
      { type: 'button', label: 'Add to calendar', url: '{{ booking.calendarUrl }}' },
      {
        type: 'text',
        small: true,
        text: 'Need to change it? <a href="{{ booking.manageUrl }}" target="_blank" style="color: inherit; font-weight: 600">Reschedule or cancel</a> up to 24 hours before.',
      },
    ],
    footerNote: 'You booked this appointment with {{ BRAND.name }}.',
    sampleData: {
      customer: { firstName: 'Alex' },
      booking: {
        service: 'Haircut and styling',
        date: 'Friday, 20 December',
        time: '14:30',
        duration: '45 minutes',
        with: 'Jordan',
        location: '12 Harbour Road, Example City',
        price: '€45.00',
        reference: 'BK-58213',
        calendarUrl: 'https://example.com/bookings/BK-58213.ics',
        manageUrl: 'https://example.com/bookings/BK-58213',
      },
    },
  },

  // Messages
  {
    id: 'contact-received',
    name: 'Contact form received',
    description: 'Confirms a message from your contact form, with a copy of it.',
    category: 'messages',
    subject: 'We received your message [#{{ reference }}]',
    preheader: 'Thanks for getting in touch. We usually reply within one business day.',
    hero: {
      label: 'Message received',
      tone: 'brand',
      title: 'We received your message',
      intro:
        "Hi {{ name }}, thanks for getting in touch. A member of our team will reply within one business day. Here's a copy of your message for your records.",
    },
    blocks: [
      {
        type: 'details',
        rows: [
          ['Reference', '#{{ reference }}'],
          ['Topic', '{{ topic }}'],
          ['Received', '{{ receivedAt }}'],
        ],
      },
      { type: 'quote', text: '{{ message | newline_to_br }}' },
      {
        type: 'text',
        small: true,
        text: 'To add more details, simply reply to this email. Your reply goes to the same conversation.',
      },
    ],
    footerNote: "You're receiving this because you sent us a message through our contact form.",
    sampleData: {
      name: 'Alex',
      reference: '10482',
      topic: 'Billing',
      receivedAt: '17 December 2026, 10:12',
      message:
        "Hello, can I switch my plan from monthly to yearly billing without losing the projects I've already set up? Thanks!",
    },
  },
  {
    id: 'simple-message',
    name: 'Simple message',
    description: 'A heading, a few lines and an optional button, all from your data.',
    category: 'messages',
    subject: '{{ title }}',
    preheader: '{{ preview }}',
    hero: { title: '{{ title }}', intro: '{{ message }}' },
    blocks: [
      {
        type: 'button',
        if: 'action.url != blank',
        label: '{{ action.label }}',
        url: '{{ action.url }}',
      },
      { type: 'text', if: 'note != blank', small: true, text: '{{ note }}' },
    ],
    footerNote: '{{ reason }}',
    sampleData: {
      title: 'Your export is ready',
      preview: 'Products export · 1,284 entries · available for 7 days.',
      message:
        'Hi Alex, the export you started earlier today has finished. You can download the file for the next 7 days.',
      action: {
        label: 'Download file',
        url: 'https://example.com/exports/products-2026-12-17.csv',
      },
      note: 'Available until 24 December 2026.',
      reason: "You're receiving this because you started an export.",
    },
  },

  // Newsletters
  {
    id: 'weekly-digest',
    name: 'Weekly digest',
    description: 'A newsletter with a feature story, more stories and a note.',
    category: 'newsletters',
    subject: '{{ publication }}: {{ feature.title }}',
    preheader: '{{ feature.text | truncate: 90 }}',
    hero: {
      label: '{{ publication }} · Issue {{ issue }}',
      tone: 'brand',
      title: '{{ feature.title }}',
      intro: '{{ feature.text }}',
    },
    blocks: [
      {
        type: 'image',
        if: 'feature.imageUrl != blank',
        src: '{{ feature.imageUrl }}',
        alt: '{{ feature.title }}',
      },
      { type: 'button', label: 'Read the story', url: '{{ feature.url }}' },
      { type: 'stories', list: 'stories', title: 'Also this week' },
      {
        type: 'note',
        if: 'teamNote != blank',
        title: '{{ teamNote.title }}',
        text: '{{ teamNote.text }}',
      },
      {
        type: 'text',
        if: 'unsubscribeUrl != blank',
        small: true,
        text: '<a href="{{ unsubscribeUrl }}" target="_blank" style="color: inherit">Unsubscribe</a>{% if preferencesUrl != blank %} · <a href="{{ preferencesUrl }}" target="_blank" style="color: inherit">Email preferences</a>{% endif %}',
      },
    ],
    footerNote: "You're receiving {{ publication }} because you subscribed to it.",
    sampleData: {
      publication: 'The Example Weekly',
      issue: 42,
      feature: {
        title: 'How small teams plan a whole quarter in one afternoon',
        text: 'Three teams share the one-page plan they rely on, what they deliberately leave out, and the weekly meeting they stopped having.',
        url: 'https://example.com/blog/quarter-planning',
      },
      stories: [
        {
          title: 'Five templates for your year-end report',
          text: 'Copy one, add your numbers, and you are done before lunch.',
          url: 'https://example.com/blog/year-end-templates',
        },
        {
          title: 'What changed in the December update',
          text: 'Faster search, shared folders and a calmer inbox.',
          url: 'https://example.com/changelog/december',
        },
        {
          title: 'Ask us anything, Thursday at 4 pm',
          text: 'A 30-minute live session with the product team.',
          url: 'https://example.com/events/ama',
        },
      ],
      teamNote: {
        title: 'A note from the team',
        text: "We're closed from 24 to 26 December. Orders placed during those days ship on the 27th. Happy holidays.",
      },
      unsubscribeUrl: 'https://example.com/unsubscribe',
      preferencesUrl: 'https://example.com/email-preferences',
    },
  },
  {
    id: 'product-update',
    name: 'Product update',
    description: 'Announces a release with its highlights.',
    category: 'newsletters',
    subject: "What's new in {{ BRAND.name }}: {{ title }}",
    preheader: '{{ intro | truncate: 90 }}',
    hero: {
      label: "What's new · {{ date }}",
      tone: 'brand',
      title: '{{ title }}',
      intro: '{{ intro }}',
    },
    blocks: [
      { type: 'image', if: 'imageUrl != blank', src: '{{ imageUrl }}', alt: '{{ title }}' },
      { type: 'highlights', list: 'highlights' },
      { type: 'button', label: 'Try it now', url: '{{ url }}' },
      {
        type: 'text',
        if: 'unsubscribeUrl != blank',
        small: true,
        text: '<a href="{{ unsubscribeUrl }}" target="_blank" style="color: inherit">Unsubscribe</a>{% if preferencesUrl != blank %} · <a href="{{ preferencesUrl }}" target="_blank" style="color: inherit">Email preferences</a>{% endif %}',
      },
    ],
    footerNote:
      "You're receiving this because you subscribed to product news from {{ BRAND.name }}.",
    sampleData: {
      date: 'December 2026',
      title: 'Shared folders are here',
      intro:
        'Put projects into folders your whole team can see, and find anything in a second with the new search.',
      url: 'https://example.com/changelog/shared-folders',
      highlights: [
        {
          title: 'Shared folders',
          text: 'Group projects by client or team, and choose who can see each folder.',
        },
        {
          title: 'Faster search',
          text: 'Results appear as you type, across every project you can open.',
        },
        {
          title: 'Calmer notifications',
          text: 'One daily summary instead of an email for every comment.',
        },
      ],
      unsubscribeUrl: 'https://example.com/unsubscribe',
      preferencesUrl: 'https://example.com/email-preferences',
    },
  },
];
