'use client';

const clouds = [
  { top: '8%', duration: 60, delay: 0, opacity: 0.12, scale: 1 },
  { top: '22%', duration: 90, delay: -20, opacity: 0.08, scale: 0.7 },
  { top: '65%', duration: 75, delay: -40, opacity: 0.1, scale: 1.2 },
  { top: '80%', duration: 110, delay: -60, opacity: 0.06, scale: 0.85 },
];

function CloudSvg({ opacity, scale }: { opacity: number; scale: number }) {
  return (
    <svg
      viewBox="0 0 200 80"
      style={{ opacity, transform: `scale(${scale})`, transformOrigin: 'left center' }}
      className="w-48 h-20"
      fill="none"
    >
      <ellipse cx="100" cy="55" rx="90" ry="25" fill="rgba(200,210,255,1)" />
      <ellipse cx="75" cy="45" rx="50" ry="30" fill="rgba(210,218,255,1)" />
      <ellipse cx="120" cy="40" rx="45" ry="28" fill="rgba(205,215,255,1)" />
      <ellipse cx="155" cy="50" rx="35" ry="20" fill="rgba(200,210,255,1)" />
      <ellipse cx="50" cy="50" rx="35" ry="18" fill="rgba(200,210,255,1)" />
    </svg>
  );
}

export default function FloatingClouds() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {clouds.map((cloud, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: cloud.top,
            left: '-220px',
            animation: `drift ${cloud.duration}s linear ${cloud.delay}s infinite`,
          }}
        >
          <CloudSvg opacity={cloud.opacity} scale={cloud.scale} />
        </div>
      ))}
    </div>
  );
}
