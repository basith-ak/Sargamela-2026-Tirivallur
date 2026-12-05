interface EducationEmblemProps {
  size?: number;
  className?: string;
}

export default function EducationEmblem({ size = 80, className = '' }: EducationEmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Outer ring */}
      <circle cx="40" cy="40" r="38" fill="#F9D84A" stroke="#E0A020" strokeWidth="2"/>
      <circle cx="40" cy="40" r="34" fill="#F2C230" stroke="#D09010" strokeWidth="1"/>
      {/* Inner circle */}
      <circle cx="40" cy="40" r="28" fill="#7A1510"/>
      {/* Book / scroll icon */}
      <rect x="27" y="32" width="26" height="18" rx="2" fill="#F9D84A" stroke="#E0A020" strokeWidth="1"/>
      <line x1="40" y1="32" x2="40" y2="50" stroke="#E0A020" strokeWidth="1.5"/>
      <line x1="30" y1="37" x2="38" y2="37" stroke="#E0A020" strokeWidth="1"/>
      <line x1="30" y1="41" x2="38" y2="41" stroke="#E0A020" strokeWidth="1"/>
      <line x1="30" y1="45" x2="38" y2="45" stroke="#E0A020" strokeWidth="1"/>
      <line x1="42" y1="37" x2="50" y2="37" stroke="#E0A020" strokeWidth="1"/>
      <line x1="42" y1="41" x2="50" y2="41" stroke="#E0A020" strokeWidth="1"/>
      <line x1="42" y1="45" x2="50" y2="45" stroke="#E0A020" strokeWidth="1"/>
      {/* Lamp/torch at top */}
      <ellipse cx="40" cy="26" rx="4" ry="5" fill="#F9D84A"/>
      <path d="M37 26 Q40 20 43 26" fill="#F97316" opacity="0.8"/>
      {/* Stars */}
      <text x="21" y="29" fontSize="6" fill="#F9D84A">★</text>
      <text x="52" y="29" fontSize="6" fill="#F9D84A">★</text>
      <text x="21" y="55" fontSize="6" fill="#F9D84A">★</text>
      <text x="52" y="55" fontSize="6" fill="#F9D84A">★</text>
      {/* Text around ring */}
      <path id="topArc" d="M 10 40 A 30 30 0 0 1 70 40" fill="none"/>
      <text fontSize="5.5" fill="#7A1510" fontFamily="serif" fontWeight="bold" textAnchor="middle">
        <textPath href="#topArc" startOffset="50%">MSM THIRUVALLUR</textPath>
      </text>
    </svg>
  );
}

