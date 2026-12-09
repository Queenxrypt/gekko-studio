import type { GraphicKind } from "./assetTheme";

/**
 * Decorative graphic for asset cards and the detail header. Abstract shapes
 * only: no company logos, no charts, no data.
 */
export function AssetGraphic({
  kind,
  accentClass,
  className,
}: {
  kind: GraphicKind;
  accentClass: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {kind === "arcs" ? (
        <g className={accentClass}>
          <path d="M120 0v40A80 80 0 0 0 40 120H0A120 120 0 0 1 120 0Z" />
          <path
            d="M120 52v24a44 44 0 0 0-44 44H52a68 68 0 0 1 68-68Z"
            opacity="0.55"
          />
          <circle cx="104" cy="104" r="12" opacity="0.85" />
        </g>
      ) : (
        <g className={accentClass}>
          <path d="M18 98h84l-10-22H28Z" />
          <path d="M34 70h52l-8-18H42Z" opacity="0.7" />
          <path d="M48 46h24l-6-14H54Z" opacity="0.45" />
        </g>
      )}
    </svg>
  );
}
