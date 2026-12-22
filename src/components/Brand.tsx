export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M20 2c9 0 16 6.6 16 15.4C36 28 24.5 36.200 20 38c-4.5-1.800-16-10-16-20.600C4 8.600 11 2 20 2z" fill="#181E4B" />
      <path d="M12.500 23.500v-4.200q.400-7.300 7.500-12.300q7.100 5 7.500 12.300v4.200z" fill="#F1A501" />
      <rect x="10" y="23.500" width="20" height="3.200" rx="1" fill="#FFF1DA" />
      <path d="M17.800 23.500v-3q0-2.200 2.200-2.200t2.200 2.200v3z" fill="#181E4B" />
      <circle cx="20" cy="6.200" r="1.300" fill="#DF6951" />
    </svg>
  );
}
