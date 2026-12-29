import {
  BRAND_ICON_URL,
  BRAND_LOGO_URL,
  BRAND_NAME,
} from "../../config/brandAssets";

interface BrandMarkProps {
  variant?: "icon" | "logo";
  className?: string;
}

export function BrandMark({
  variant = "icon",
  className = "",
}: BrandMarkProps) {
  if (variant === "logo") {
    return (
      <img
        src={BRAND_LOGO_URL}
        alt={`Logotipo ${BRAND_NAME}`}
        className={`h-8 w-auto object-contain select-none ${className}`}
        draggable={false}
      />
    );
  }

  return (
    <div
      className={`h-10 w-10 rounded-xl bg-white flex items-center justify-center p-1.5 shadow-sm ring-1 ring-black/5 shrink-0 ${className}`}
    >
      <img
        src={BRAND_ICON_URL}
        alt={`Ícone ${BRAND_NAME}`}
        className="w-full h-full object-contain select-none"
        draggable={false}
      />
    </div>
  );
}

export default BrandMark;
