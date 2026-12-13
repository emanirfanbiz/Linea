
export const FLAT_SHIPPING_CENTS = 800;

export const money = (cents) =>
  `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const shippingFor = (subtotalCents, thresholdCents) =>
  subtotalCents >= thresholdCents ? 0 : FLAT_SHIPPING_CENTS;

export const isToken = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v);

export const sizeText = (label) => (label === 'One size' ? 'One size' : label ? `Size ${label}` : '');

export const US_STATES = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'],
  ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'], ['DC', 'District of Columbia'], ['FL', 'Florida'],
  ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'], ['IN', 'Indiana'],
  ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'], ['ME', 'Maine'],
  ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'], ['MS', 'Mississippi'],
  ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'], ['NH', 'New Hampshire'],
  ['NJ', 'New Jersey'], ['NM', 'New Mexico'], ['NY', 'New York'], ['NC', 'North Carolina'], ['ND', 'North Dakota'],
  ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'], ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'],
  ['SC', 'South Carolina'], ['SD', 'South Dakota'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'],
  ['VT', 'Vermont'], ['VA', 'Virginia'], ['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'],
  ['WY', 'Wyoming'],
];

export const EMPTY_FORM = {
  email: '', firstName: '', lastName: '', address1: '', address2: '',
  city: '', state: '', postalCode: '', phone: '',
};

const NAME = /^[\p{L}][\p{L} .'’-]*$/u;
const SAFE = /^[^<>\u0000-\u001f\u007f]*$/;

// Mirrors the server rules (the server is the one that actually enforces them).
export function validateForm(form) {
  const v = (k) => form[k].trim();
  const e = {};
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(v('email')) || v('email').length > 120) e.email = 'Enter a valid email address.';
  if (!NAME.test(v('firstName')) || v('firstName').length > 50) e.firstName = 'Enter your first name.';
  if (!NAME.test(v('lastName')) || v('lastName').length > 50) e.lastName = 'Enter your last name.';
  if (v('address1').length < 3 || v('address1').length > 100 || !SAFE.test(v('address1'))) e.address1 = 'Enter your street address.';
  if (v('address2').length > 100 || !SAFE.test(v('address2'))) e.address2 = 'This line is too long.';
  if (!NAME.test(v('city')) || v('city').length < 2 || v('city').length > 60) e.city = 'Enter your city.';
  if (!US_STATES.some(([code]) => code === v('state'))) e.state = 'Choose a state.';
  if (!/^\d{5}(-\d{4})?$/.test(v('postalCode'))) e.postalCode = 'Enter a 5-digit ZIP code.';
  const phone = v('phone');
  if (phone && (!/^[0-9+()\-. ]+$/.test(phone) || phone.replace(/\D/g, '').length < 7 || phone.length > 20)) {
    e.phone = 'Enter a valid phone number or leave it empty.';
  }
  return e;
}