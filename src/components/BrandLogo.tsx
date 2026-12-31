import logoMark from '../../images/logo.png';

interface BrandLogoProps {
  className?: string;
  iconOnly?: boolean;
}

export const BrandLogo = ({ className = '', iconOnly }: BrandLogoProps) => {
  const isCompactSquare = iconOnly || /\bw-(6|7|8|9|10)\b/.test(className);
  const isLarge = /\bh-(12|14|16)\b/.test(className);

  if (isCompactSquare) {
    return (
      <img
        src={logoMark}
        alt="Payment Workbench"
        className={`rounded-lg object-contain shadow-xs ${className}`}
        draggable={false}
      />
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 sm:gap-2 shrink-0 select-none ${className}`}>
      <img
        src={logoMark}
        alt=""
        aria-hidden="true"
        className={`${isLarge ? 'h-11 w-11 rounded-2xl' : 'h-6 w-6 sm:h-7 sm:w-7 rounded-lg'} shrink-0 object-contain shadow-xs`}
        draggable={false}
      />
      <span
        className={`${
          isLarge ? 'text-2xl' : 'text-[13.5px] sm:text-[15px]'
        } font-extrabold tracking-tight text-slate-900 dark:text-white leading-none whitespace-nowrap`}
      >
        Payment <span className="text-blue-600 dark:text-blue-400">Workbench</span>
      </span>
    </span>
  );
};
