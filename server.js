
const express = require('express');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PRODUCTS = {
  'book-1': { amount: 9900, title: 'Height & Posture Guide' },
  'book-2': { amount: 19900, title: 'Facial Development: Myths vs Facts' },
  'book-3': { amount: 4900, title: 'Face Debloat E-book' },
  'book-4': { amount: 14900, title: 'Look & Style Confidence Guide' }
};

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

app.post('/create-order', async (req, res) => {
  try {
    if (!keyId || !keySecret) {
      return res.status(500).json({ error: 'Payment keys are not configured.' });
    }

    const product = PRODUCTS[req.body.productId];
    if (!product) return res.status(400).json({ error: 'Invalid product.' });

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

    const order = await razorpay.orders.create({
      amount: product.amount,
      currency: 'INR',
      receipt: `${req.body.productId}-${Date.now()}`,
      notes: { productId: req.body.productId, title: product.title }
    });

    res.json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      key: keyId
    });
  } catch (error) {
    res.status(500).json({ error: 'Could not create order.' });
  }
});

app.post('/verify-payment', (req, res) => {
  try {
    if (!keySecret) {
      return res.status(500).json({ verified: false, error: 'Payment verification is not configured.' });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ verified: false, error: 'Missing payment fields.' });
    }

    const expected = crypto.createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(razorpay_signature, 'hex');

    const verified = a.length === b.length && crypto.timingSafeEqual(a, b);

    return res.status(verified ? 200 : 400).json({ verified });
  } catch (error) {
    return res.status(400).json({ verified: false, error: 'Invalid request.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

