import crypto from 'node:crypto';
import { env } from '../config/env.js';

const TOLERANCE_SECONDS = 300; // events older than 5 minutes are refused

function sign(timestamp, rawBody) {
  return crypto.createHmac('sha256', env.DEMO_PAYMENT_SECRET).update(`${timestamp}.${rawBody}`).digest('hex');
}

// The only file to replace when a real payment gateway exists.
export const demoProvider = {
  name: 'demo',

  newReference() {
    return `demo_${crypto.randomBytes(16).toString('hex')}`;
  },

  // Plays the part of the gateway: builds and signs a "payment succeeded" event.
  // A real gateway does this on its own servers and calls our webhook.
  buildSignedEvent(order) {
    const body = JSON.stringify({
      id: `evt_${crypto.randomBytes(12).toString('hex')}`,
      type: 'payment.succeeded',
      orderToken: order.token,
      reference: order.paymentRef,
    });
    const t = Math.floor(Date.now() / 1000);
    return { body, signature: `t=${t},v1=${sign(t, body)}` };
  },

  // Returns the parsed event, or null if the signature is missing, wrong or too old.
  verifyEvent(rawBody, header) {
    if (typeof rawBody !== 'string' || typeof header !== 'string' || header.length > 200) return null;
    const match = /^t=(\d{1,12}),v1=([a-f0-9]{64})$/.exec(header);
    if (!match) return null;
    const t = Number(match[1]);
    if (Math.abs(Date.now() / 1000 - t) > TOLERANCE_SECONDS) return null;

    const expected = Buffer.from(sign(t, rawBody), 'hex');
    const given = Buffer.from(match[2], 'hex');
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;

    try {
      return JSON.parse(rawBody);
    } catch {
      return null;
    }
  },
};
