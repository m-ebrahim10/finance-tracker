const PATHS = {
  coffee: "M6 8h10v5a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V8zm12 1h1a2 2 0 0 1 0 4h-1M8 3v2m4-2v2m4-2v2",
  cart: "M3 5h2l2 10h10l2-7H7m0 0L6 5m3 14a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  car: "M4 14v3h2v-2h12v2h2v-3M5 14l1.5-5h11L19 14M7 16.5h.01M17 16.5h.01",
  phone: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm4 14h.01",
  food: "M4 10h16M6 10v8m4-8v8m4-12v12m4-8v8",
  receipt: "M6 3h12v18l-2-1-2 1-2-1-2 1-2-1-2 1V3zm3 5h6m-6 4h6m-6 4h4",
  cocktail: "M6 5h12l-5 7v5h3v2H8v-2h3v-5L6 5zm3.5 2h5",
  basket: "M4 8h16l-1.5 10H5.5L4 8zm4-3 1 3m6-3-1 3M9 12h6",
  bill: "M6 4h12v16H6V4zm3 4h6m-6 3h6m-6 3h4",
  home: "M4 11l8-7 8 7v9H4v-9zm5 9v-5h6v5",
  refresh: "M4 12a8 8 0 0 1 13.5-5.8M20 12a8 8 0 0 1-13.5 5.8M17 4v4h4M7 20v-4H3",
  wallet: "M3 7h18v12H3V7zm0 0 2-3h14l2 3m11 5h-4a2 2 0 0 0 0 4h4",
  tag: "M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9-9-9zm5-4.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  plus: "M12 5v14m-7-7h14",
  cloud: "M8 17h9a4 4 0 0 0 0-8 6 6 0 0 0-11.5 2A3.5 3.5 0 0 0 8 17zM12 17V9m0 0-2.5 2.5M12 9l2.5 2.5",
  check: "M5 12l4 4L19 6",
  file: "M7 3h7l5 5v13H7V3zm7 0v5h5",
  list: "M9 6h11M9 12h11M9 18h11M5 6h.01M5 12h.01M5 18h.01",
  pencil: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z",
};

export default function Glyph({ name = "receipt", className = "h-5 w-5" }) {
  const d = PATHS[name] || PATHS.receipt;
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
