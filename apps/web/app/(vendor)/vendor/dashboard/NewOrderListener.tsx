'use client';
import { useEffect } from 'react';
import { io } from 'socket.io-client';

export function NewOrderListener({ accessToken }: { accessToken: string }) {
  useEffect(() => {
    if (!accessToken) return;
    const socket = io(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001', {
      auth: { token: accessToken },
      transports: ['websocket'],
    });
    socket.on('order:new', (order: { orderNumber: string; total: number }) => {
      if (typeof window !== 'undefined') {
        const msg = `New order #${order.orderNumber} — R${order.total.toFixed(2)}`;
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('ShopNova — New Order', { body: msg });
        } else {
          alert(msg);
        }
      }
    });
    return () => { socket.disconnect(); };
  }, [accessToken]);
  return null;
}
