import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

const base = (size = 22): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});

export const IconToday = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

export const IconPath = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M5 5.5h3.5a3 3 0 0 1 3 3v10.5a2.5 2.5 0 0 0-2.5-2.5H5z" />
    <path d="M19 5.5h-3.5a3 3 0 0 0-3 3v10.5a2.5 2.5 0 0 1 2.5-2.5H19z" />
  </svg>
);

export const IconPractice = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <path d="M7.5 6v7M12 6v7M16.5 6v7" />
    <path d="M6 13h3M10.5 13h3M15 13h3" strokeWidth="2.4" />
  </svg>
);

export const IconSheet = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4 7h16M4 10h16M4 13h16M4 16h16" strokeWidth="1.1" opacity=".55" />
    <ellipse cx="9" cy="16" rx="2" ry="1.5" fill="currentColor" stroke="none" transform="rotate(-20 9 16)" />
    <path d="M10.8 15.6V6.5l5 -1.2" />
  </svg>
);

export const IconStats = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M5 19V11M10 19V6M15 19v-6M20 19V9" />
  </svg>
);

export const IconPlay = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" />
  </svg>
);

export const IconPause = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="6.5" y="5.5" width="3.8" height="13" rx="1" fill="currentColor" stroke="none" />
    <rect x="13.7" y="5.5" width="3.8" height="13" rx="1" fill="currentColor" stroke="none" />
  </svg>
);

export const IconStop = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor" stroke="none" />
  </svg>
);

export const IconBack = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M14.5 5.5 8 12l6.5 6.5" />
  </svg>
);

export const IconNext = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M9.5 5.5 16 12l-6.5 6.5" />
  </svg>
);

export const IconCheck = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const IconClose = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const IconLoop = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M17 4.5 19.5 7 17 9.5" />
    <path d="M4.5 11.5V10A3 3 0 0 1 7.5 7h12" />
    <path d="M7 19.5 4.5 17 7 14.5" />
    <path d="M19.5 12.5V14a3 3 0 0 1-3 3h-12" />
  </svg>
);

export const IconStep = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M6 5.5v13l9-6.5z" fill="currentColor" stroke="none" />
    <path d="M18 5.5v13" strokeWidth="2.4" />
  </svg>
);

export const IconRestart = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M6 5.5v13" strokeWidth="2.4" />
    <path d="M18 5.5v13L9 12z" fill="currentColor" stroke="none" />
  </svg>
);

export const IconSpeaker = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </svg>
);

export const IconFlame = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 21c3.6 0 6-2.4 6-5.8 0-3.4-2.4-5.3-3.6-8.2-.4 2-1.4 3-2.6 3.6.2-2.7-.9-5.5-3.3-7.1.3 3.2-2.5 5.4-2.5 9.4C6 18.6 8.4 21 12 21z" />
  </svg>
);

export const IconUpload = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9" />
    <path d="M4.5 15v2.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V15" />
  </svg>
);

export const IconEdit = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4.5 19.5 5.3 15.6 15.8 5.1a1.9 1.9 0 0 1 2.7 0l.4.4a1.9 1.9 0 0 1 0 2.7L8.4 18.7z" />
  </svg>
);

export const IconTrash = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7" />
  </svg>
);

export const IconSettings = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" />
  </svg>
);

export const IconSparkle = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 3.5c.6 4.2 2.3 5.9 6.5 6.5-4.2.6-5.9 2.3-6.5 6.5-.6-4.2-2.3-5.9-6.5-6.5 4.2-.6 5.9-2.3 6.5-6.5z" />
    <path d="M18.5 15.5c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5z" />
  </svg>
);
