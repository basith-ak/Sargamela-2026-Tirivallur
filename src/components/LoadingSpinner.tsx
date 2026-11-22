interface LoadingSpinnerProps {
  size?: number;
  className?: string;
}

export default function LoadingSpinner({ size = 40, className = '' }: LoadingSpinnerProps) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="animate-spin"
      >
        <circle
          cx="20"
          cy="20"
          r="16"
          stroke="#F5F6FA"
          strokeWidth="4"
        />
        <path
          d="M20 4 A 16 16 0 0 1 36 20"
          stroke="#C93044"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M36 20 A 16 16 0 0 1 20 36"
          stroke="#F9D84A"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

