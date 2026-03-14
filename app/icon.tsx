import { ImageResponse } from 'next/og';

// Route segment config
export const runtime = 'edge';

// Image metadata
export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

// Image generation
export default function Icon() {
  return new ImageResponse(
    (
      // ImageResponse JSX element
      <div
        style={{
          fontSize: 24,
          background: '#2563eb', // blue-600
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '8px', // Equivalent to rounded-xl
          color: 'white',
          fontWeight: 800,
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
           <path d="M2 10v3" />
           <path d="M6 6v11" />
           <path d="M10 3v18" />
           <path d="M14 8v7" />
           <path d="M18 5v13" />
           <path d="M22 10v3" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
