const crypto = require('crypto');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return { statusCode: 500, body: JSON.stringify({ error: 'Payment verification is not configured.' }) };
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = JSON.parse(event.body || '{}');
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return { statusCode: 400, body: JSON.stringify({ verified: false, error: 'Missing payment fields.' }) };
    const expected = crypto.createHmac('sha256', secret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(razorpay_signature, 'hex');
    const verified = a.length === b.length && crypto.timingSafeEqual(a, b);
    return { statusCode: verified ? 200 : 400, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ verified }) };
  } catch (_) {
    return { statusCode: 400, body: JSON.stringify({ verified: false, error: 'Invalid request.' }) };
  }
};
