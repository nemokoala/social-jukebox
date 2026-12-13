const shapes = {
  power: <path d="M12 2v10M6.6 5.7a9 9 0 1 0 10.8 0" />,
  host: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <circle cx="10" cy="12" r="5" />
      <path d="M10 12h.01M19 8v5l-2 2" />
    </>
  ),
  guests: (
    <>
      <circle cx="9" cy="8" r="4" />
      <path d="M2 20a7 7 0 0 1 14 0M16 5a3.5 3.5 0 0 1 0 7m2 2q4 1 4 6" />
    </>
  ),
  listen: (
    <>
      <path d="M3 16v-4a9 9 0 0 1 18 0v4" />
      <rect x="3" y="12" width="5" height="9" rx="2" />
      <rect x="16" y="12" width="5" height="9" rx="2" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M9 9a3 3 0 1 1 5 2.2q-2 1.4-2 2.8m0 3h.01" />
    </>
  ),
  enter: <path d="M3 12h17m-7-7 7 7-7 7" />,
  code: <path d="M9 3 6 21M18 3l-3 18M3 9h18M2 15h18" />,
  wave: <path d="M2 10v4m4-8v12m4-16v20m4-15v10m4-12v14m4-9v4" />,
};

export function JukeIcon({
  name,
  className,
}: {
  name: keyof typeof shapes;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shapes[name]}
    </svg>
  );
}
