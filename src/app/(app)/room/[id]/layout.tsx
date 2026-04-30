export default function WatchRoomLayout({ children }: { children: React.ReactNode }) {
  // Watch room gets full-height treatment
  return <div className="h-[calc(100vh-80px)]">{children}</div>;
}
