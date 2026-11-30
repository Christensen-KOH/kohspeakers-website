export default function Logo() {
  return (
    <svg className="logo" viewBox="0 0 230 64" role="img" aria-label="KOH Speakers">
      <path d="M32 6a26 26 0 1 0 14.5 47.6L58 58l-4.2-10.9A26 26 0 0 0 32 6Z" fill="#20ab9f" />
      <circle cx="32" cy="32" r="17" fill="#fdfdfd" />
      <text x="32" y="38.5" textAnchor="middle" fontFamily="Montserrat, Arial, sans-serif" fontWeight="700" fontSize="18" fill="#20ab9f">K</text>
      <text x="70" y="31" fontFamily="Montserrat, Arial, sans-serif" fontWeight="700" fontSize="24" fill="#264653">KOH</text>
      <text x="70" y="54" fontFamily="Montserrat, Arial, sans-serif" fontWeight="600" fontSize="17" letterSpacing="2" fill="#5d7280">SPEAKERS</text>
    </svg>
  );
}
