/**
 * Single source of truth for company and contact details.
 * Used by the header, footer, contact page and metadata. A null value is hidden, not guessed.
 */
export const company = {
  name: 'Genstratum',
  tagline: 'Connected, predictive and automated operations for industry.',
  description:
    'Genstratum builds AI software that connects business systems, predicts operational change, optimizes decisions and automates complex workflows for manufacturing, logistics, warehousing and supply chains.',
};

export const founder = {
  name: 'Jamuna S',
  role: 'Founder, Genstratum',
  credentials: [
    { title: 'Enterprise AI', place: 'IBM and EY' },
    { title: 'Product Management', place: 'Indian School of Business (ISB)' },
  ],
};

interface Contact {
  email: string | null;
  phone: string | null;
  address: string[] | null;
  linkedin: string | null;
  /** URL that accepts a JSON POST from the contact form. Set with PUBLIC_CONTACT_ENDPOINT. */
  formEndpoint: string | null;
}
const defaults = { email: 'jamunarani@genstratum.in' };
export const contact: Contact = {
  email: import.meta.env.PUBLIC_CONTACT_EMAIL || defaults.email,
  phone: '+91 90432 87277',
  address: ['5-A3, T5 Tower, 3rd Floor, Crown Residences', 'EVR High Road, Koyambedu, Maduravoyal', 'Chennai, Tamil Nadu – 600107, India'],
  linkedin: null,
  formEndpoint: import.meta.env.PUBLIC_CONTACT_ENDPOINT || null,
};

export interface NavItem { href: string; label: string; children?: { href: string; label: string; line: string }[] }
export const nav: NavItem[] = [
  { href: '/platform/', label: 'Platform' },
  { href: '/capabilities/', label: 'Capabilities', children: [
    { href: '/capabilities/#predictive', label: 'Predictive Intelligence', line: 'Forecast demand, stock, delays and disruption' },
    { href: '/capabilities/#optimization', label: 'Operational Optimization', line: 'Better routes, capacity, resources and SLAs' },
    { href: '/capabilities/#agentic', label: 'Agentic AI', line: 'Agents that coordinate work across systems' },
    { href: '/use-cases/', label: 'Use cases', line: 'Six operational moments, handled earlier' },
  ] },
  { href: '/industries/', label: 'Industries', children: [
    { href: '/industries/#manufacturing', label: 'Manufacturing', line: 'Production, materials and downtime' },
    { href: '/industries/#logistics', label: 'Logistics', line: 'Freight, detention and delivery' },
    { href: '/industries/#supply-chain', label: 'Supply chain', line: 'Demand, stock and replenishment' },
    { href: '/industries/#warehouse', label: 'Warehouse', line: 'Space, stock and floor workflows' },
  ] },
  { href: '/ai-automation/', label: 'AI and Automation' },
  { href: '/about/', label: 'About' },
];
