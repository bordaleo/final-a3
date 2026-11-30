/** Marca do logo: radar estilizado dentro de um quadrado arredondado verde. */
export default function MarcaLogo({ tamanho = 40 }) {
  return (
    <span className="logo-marca" aria-hidden="true">
      <svg viewBox="0 0 40 40" width={tamanho} height={tamanho}>
        <defs>
          <linearGradient id="logo-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3fd47f" />
            <stop offset="1" stopColor="#0f7a3b" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="12" fill="url(#logo-grad)" />
        <g fill="none" stroke="#fff" strokeWidth="1.6" strokeOpacity="0.55">
          <circle cx="20" cy="21" r="12" />
          <circle cx="20" cy="21" r="7" />
        </g>
        <path d="M20 21 31 14.5A12.8 12.8 0 0 1 32.6 21Z" fill="#fff" fillOpacity="0.35" />
        <path d="M20 21 31 14.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <circle cx="20" cy="21" r="2.4" fill="#fff" />
        <circle cx="13.5" cy="15" r="1.7" fill="#d7f7e3" />
      </svg>
    </span>
  );
}
