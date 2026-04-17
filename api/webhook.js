module.exports = (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const event = req.body?.meta?.event_name || 'unknown';

  // LemonSqueezy webhook events
  switch (event) {
    case 'order_created':
    case 'order_confirmed':
    case 'subscription_created':
      console.log('Payment confirmed:', req.body);
      break;
    default:
      console.log('Webhook received:', event);
  }

  res.json({ received: true, event });
};
