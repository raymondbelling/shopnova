'use client';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import Link from 'next/link';

interface Location {
  lat: number;
  lng: number;
}

export default function TrackingPage({ params }: { params: { id: string } }) {
  const [location, setLocation] = useState<Location | null>(null);
  const [agentName, setAgentName] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('delivery_location', (data: { orderId: string; location: Location; agentName?: string }) => {
      if (data.orderId === params.id) {
        setLocation(data.location);
        setAgentName(data.agentName ?? null);
        setLastUpdated(new Date());
      }
    });

    return () => { socket.disconnect(); };
  }, [params.id]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-4">
        <Link href={`/orders/${params.id}`} className="text-sm text-brand hover:underline">← Back to Order</Link>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">Live Delivery Tracking</h1>
          <div className={`flex items-center gap-1.5 text-xs font-medium ${connected ? 'text-green-600' : 'text-gray-400'}`}>
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
            {connected ? 'Connected' : 'Connecting…'}
          </div>
        </div>

        {/* Map placeholder */}
        <div className="bg-gray-100 rounded-xl h-64 flex items-center justify-center mb-5 overflow-hidden relative">
          {location ? (
            <div className="text-center">
              <div className="text-4xl mb-2">📍</div>
              <p className="text-sm font-semibold text-gray-700">Agent is nearby</p>
              <p className="text-xs text-gray-500 mt-1">
                {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {/* Integrate react-leaflet or Google Maps here for a real map */}
                (Map integration — use react-leaflet or @vis.gl/react-google-maps)
              </p>
            </div>
          ) : (
            <div className="text-center text-gray-400">
              <div className="text-5xl mb-3">🗺️</div>
              <p className="text-sm font-medium">Waiting for agent location…</p>
              <p className="text-xs mt-1">Location updates will appear here in real-time</p>
            </div>
          )}
        </div>

        {/* Agent info */}
        <div className="flex items-center justify-between p-4 bg-indigo-50 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-200 flex items-center justify-center text-indigo-700 font-bold">
              {agentName?.[0]?.toUpperCase() ?? '🚚'}
            </div>
            <div>
              <p className="font-semibold text-sm text-gray-900">{agentName ?? 'Delivery Agent'}</p>
              <p className="text-xs text-gray-500">On their way to you</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-indigo-700">Within 2 hours</p>
            {lastUpdated && (
              <p className="text-xs text-gray-400">Updated {lastUpdated.toLocaleTimeString()}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
