const PRODUCTS = {
  'book-1': { amount: 9900, title: 'Height & Posture Guide' },
  'book-2': { amount: 19900, title: 'Facial Development: Myths vs Facts' },
  'book-3': { amount: 4900, title: 'Face Debloat E-book' },
  'book-4': { amount: 14900, title: 'Look & Style Confidence Guide' }
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return { statusCode: 500, body: JSON.stringify({ error: 'Payment keys are not configured on this site.' }) };
  try {
    const { productId } = JSON.parse(event.body || '{}');
    const product = PRODUCTS[productId];
    if (!product) return { statusCode: 400, body: JSON.stringify({ error: 'Invalid product.' }) };
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: product.amount, currency: 'INR', receipt: `${productId}-${Date.now()}`, notes: { productId, title: product.title } })
    });
    const order = await response.json();
    if (!response.ok) return { statusCode: 502, body: JSON.stringify({ error: 'Razorpay could not create the order.' }) };
    return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: order.id, amount: order.amount, currency: order.currency, key: keyId }) };
  } catch (_) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid request.' }) };
  }
};
