import { FiLoader } from 'react-icons/fi';

const Button = ({
  children,
  variant = 'primary',
  type = 'button',
  isLoading = false,
  disabled = false,
  fullWidth = false,
  onClick,
  className = '',
}) => {
  const baseClasses = 'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 focus-visible:outline-none';

  const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    danger: 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 py-2.5 px-5 rounded-xl',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`${baseClasses} ${variants[variant] || variants.primary} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {isLoading && <FiLoader className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
};

export default Button;
