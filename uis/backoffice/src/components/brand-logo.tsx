/** Simbolo de TrackFlow sin fondo: toma el color del texto que lo rodea. */
export function BrandSymbol() {
  return (
    <svg viewBox="5 8.25 38 31.5" fill="currentColor" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 8.25H16.4V21.7H5Z" />
      <path d="M34 8.25H43V21.7H30.7V39.75H17.1V25.5Z" />
    </svg>
  );
}

/** Logo del menu lateral, en negativo sobre azul oscuro. */
export function SidebarBrand() {
  return (
    <div className="brand">
      <BrandSymbol />
      <span>
        Track<span className="brand-flow">Flow</span>
        <span className="brand-product">Backoffice</span>
      </span>
    </div>
  );
}
