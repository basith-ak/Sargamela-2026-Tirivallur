'use client';

import { useEffect } from 'react';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-bgpage">
      <div className="text-center">
        <div className="text-6xl mb-4">⚠️</div>
        <h2 className="font-oswald font-bold text-2xl text-gray-800 mb-2">Something went wrong</h2>
        <p className="text-gray-500 text-sm mb-6">{error.message}</p>
        <button
          onClick={reset}
          className="bg-crimson hover:bg-crimson-dark text-white font-oswald font-bold px-6 py-3 rounded-xl transition-colors"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

