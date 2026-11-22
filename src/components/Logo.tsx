interface LogoProps {
  size?: number;
  className?: string;
}

export default function Logo({ size = 48, className = '' }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Outer petals */}
      <ellipse cx="24" cy="34" rx="5" ry="14" fill="#C93044" transform="rotate(0 24 24)" opacity="0.9"/>
      <ellipse cx="24" cy="34" rx="5" ry="14" fill="#E0784A" transform="rotate(45 24 24)" opacity="0.9"/>
      <ellipse cx="24" cy="34" rx="5" ry="14" fill="#F9D84A" transform="rotate(90 24 24)" opacity="0.9"/>
      <ellipse cx="24" cy="34" rx="5" ry="14" fill="#C93044" transform="rotate(135 24 24)" opacity="0.9"/>
      <ellipse cx="24" cy="34" rx="5" ry="14" fill="#E0784A" transform="rotate(180 24 24)" opacity="0.9"/>
      <ellipse cx="24" cy="34" rx="5" ry="14" fill="#F9D84A" transform="rotate(225 24 24)" opacity="0.9"/>
      <ellipse cx="24" cy="34" rx="5" ry="14" fill="#C93044" transform="rotate(270 24 24)" opacity="0.9"/>
      <ellipse cx="24" cy="34" rx="5" ry="14" fill="#E0784A" transform="rotate(315 24 24)" opacity="0.9"/>
      {/* Inner layer */}
      <ellipse cx="24" cy="31" rx="4" ry="10" fill="#F9D84A" transform="rotate(22.5 24 24)" opacity="0.8"/>
      <ellipse cx="24" cy="31" rx="4" ry="10" fill="#C93044" transform="rotate(67.5 24 24)" opacity="0.8"/>
      <ellipse cx="24" cy="31" rx="4" ry="10" fill="#F9D84A" transform="rotate(112.5 24 24)" opacity="0.8"/>
      <ellipse cx="24" cy="31" rx="4" ry="10" fill="#C93044" transform="rotate(157.5 24 24)" opacity="0.8"/>
      <ellipse cx="24" cy="31" rx="4" ry="10" fill="#F9D84A" transform="rotate(202.5 24 24)" opacity="0.8"/>
      <ellipse cx="24" cy="31" rx="4" ry="10" fill="#C93044" transform="rotate(247.5 24 24)" opacity="0.8"/>
      <ellipse cx="24" cy="31" rx="4" ry="10" fill="#F9D84A" transform="rotate(292.5 24 24)" opacity="0.8"/>
      <ellipse cx="24" cy="31" rx="4" ry="10" fill="#C93044" transform="rotate(337.5 24 24)" opacity="0.8"/>
      {/* Center circle */}
      <circle cx="24" cy="24" r="8" fill="#F9D84A"/>
      <circle cx="24" cy="24" r="5" fill="#F2C230"/>
      <circle cx="24" cy="24" r="3" fill="#E0A020"/>
    </svg>
  );
}

