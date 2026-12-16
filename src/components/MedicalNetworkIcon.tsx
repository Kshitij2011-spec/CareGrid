export function MedicalNetworkIcon({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect x="2" y="2" width="24" height="24" rx="7" fill="#007AFF" />
      <path
        d="M14 7.5V20.5M7.5 14H20.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="8.5" cy="8.5" r="1.5" fill="#FFFFFF" fillOpacity="0.9" />
      <circle cx="19.5" cy="19.5" r="1.5" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
}
