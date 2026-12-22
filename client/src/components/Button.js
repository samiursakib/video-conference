import { cn } from "../utils/helper";

const Button = ({
  className,
  label,
  onClick,
  icon,
  disabled,
  circle,
}) => {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn([
        "flex items-center justify-center hover:bg-dim px-1 py-1 space-x-2 hover:cursor-pointer transition-all",
        className,
        {
          "rounded-full w-[40px] h-[40px]": circle,
          "rounded-sm h-full": !circle,
        },
      ])}
      onClick={onClick}
      disabled={disabled}
    >
      <span>{icon}</span>
    </button>
  );
};

export default Button;
