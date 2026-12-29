import { initializePaddle, type Paddle } from '@paddle/paddle-js';

let paddleInstance: Paddle | undefined;

const apiUrl = () =>
  (import.meta.env.VITE_API_URL || 'https://careagent-ai-be-production.up.railway.app').replace(/\/+$/, '');

export const getPaddle = async (): Promise<Paddle | undefined> => {
  if (paddleInstance) return paddleInstance;
  const environment = import.meta.env.VITE_PADDLE_ENVIRONMENT;
  if (environment !== 'sandbox') {
    throw new Error('Paddle is configured for sandbox only.');
  }
  const token = import.meta.env.VITE_PADDLE_CLIENT_TOKEN;
  if (!token) throw new Error('Paddle checkout is not configured.');

  paddleInstance = await initializePaddle({
    environment,
    token,
  });

  return paddleInstance;
};

export const openPaddleCheckout = async (
  authToken: string,
  planKey: string,
  interval: 'monthly' | 'annual' = 'monthly',
) => {
  const response = await fetch(`${apiUrl()}/api/paddle/create-transaction`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ planKey, interval }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Paddle checkout is unavailable.');
  if (typeof data.transactionId !== 'string' || !data.transactionId) {
    throw new Error('Paddle did not return a checkout transaction.');
  }

  const paddle = await getPaddle();
  if (!paddle) throw new Error('Paddle checkout could not be initialized.');
  paddle.Checkout.open({ transactionId: data.transactionId });
};
