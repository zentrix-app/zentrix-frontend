import * as React from 'react';

export interface DesignIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
}

// Stroke icons drawn for the portal redesign (24px grid, 1.75 stroke)
function createIcon(
  displayName: string,
  children: React.ReactNode,
  defaultStroke = 1.75
): React.FC<DesignIconProps> {
  function DesignIcon({ size = 18, strokeWidth = defaultStroke, ...props }: DesignIconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth={strokeWidth}
        strokeLinecap='round'
        strokeLinejoin='round'
        aria-hidden='true'
        {...props}
      >
        {children}
      </svg>
    );
  }
  DesignIcon.displayName = displayName;
  return DesignIcon;
}

export const DesignIcons = {
  zLogo: createIcon('ZLogo', <path d='M7.5 7.5h9l-9 9h9' />, 2.4),
  zChevronDown: createIcon('ZChevronDown', <path d='m6 9 6 6 6-6' />),
  zChevronRight: createIcon('ZChevronRight', <path d='m9 6 6 6-6 6' />),
  zOverview: createIcon(
    'ZOverview',
    <>
      <rect x='3' y='3' width='7' height='9' rx='1.5' />
      <rect x='14' y='3' width='7' height='5' rx='1.5' />
      <rect x='14' y='12' width='7' height='9' rx='1.5' />
      <rect x='3' y='16' width='7' height='5' rx='1.5' />
    </>
  ),
  zAiAgent: createIcon(
    'ZAiAgent',
    <>
      <path d='M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z' />
      <path d='M5 17l.9 2.1L8 20l-2.1.9L5 23l-.9-2.1L2 20l2.1-.9z' />
      <path d='M19 15l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z' />
    </>
  ),
  zNetwork: createIcon(
    'ZNetwork',
    <>
      <circle cx='12' cy='5' r='2.5' />
      <circle cx='5' cy='19' r='2.5' />
      <circle cx='19' cy='19' r='2.5' />
      <path d='M12 7.5v4M6.5 17l4-5.5M17.5 17l-4-5.5' />
    </>
  ),
  zTrades: createIcon('ZTrades', <path d='M3 12h4l3-8 4 16 3-8h4' />),
  zWallet: createIcon(
    'ZWallet',
    <>
      <rect x='3' y='6' width='18' height='14' rx='2.5' />
      <path d='M3 10h18M16 15h2' />
      <path d='M6 6V5a2 2 0 0 1 2-2h9' />
    </>
  ),
  zBell: createIcon(
    'ZBell',
    <>
      <path d='M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9' />
      <path d='M10.3 21a1.94 1.94 0 0 0 3.4 0' />
    </>
  ),
  // Gear; the design's sun-like glyph clashed with the theme toggle
  zSettings: createIcon(
    'ZSettings',
    <>
      <path d='M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' />
      <circle cx='12' cy='12' r='3' />
    </>
  ),
  zSun: createIcon(
    'ZSun',
    <>
      <circle cx='12' cy='12' r='4' />
      <path d='M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41' />
    </>
  ),
  zMoon: createIcon('ZMoon', <path d='M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z' />),
  zCopy: createIcon(
    'ZCopy',
    <>
      <rect x='9' y='9' width='11' height='11' rx='2' />
      <path d='M5 15V6a1 1 0 0 1 1-1h9' />
    </>
  ),
  zSearch: createIcon(
    'ZSearch',
    <>
      <circle cx='11' cy='11' r='7' />
      <path d='m20 20-3.5-3.5' />
    </>
  ),
  zGlobe: createIcon(
    'ZGlobe',
    <>
      <circle cx='12' cy='12' r='9' />
      <path d='M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18' />
    </>
  ),
  zDownload: createIcon('ZDownload', <path d='M12 4v11M7 10l5 5 5-5M5 20h14' />),
  zUserPlus: createIcon(
    'ZUserPlus',
    <>
      <circle cx='9' cy='8' r='4' />
      <path d='M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6' />
    </>
  ),
  zUsers: createIcon(
    'ZUsers',
    <>
      <circle cx='9' cy='8' r='4' />
      <path d='M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-5-6.7' />
    </>
  ),
  zLink: createIcon(
    'ZLink',
    <>
      <path d='M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7' />
      <path d='M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7' />
    </>
  ),
  zInfo: createIcon(
    'ZInfo',
    <>
      <circle cx='12' cy='12' r='9' />
      <path d='M12 11v5M12 8h.01' />
    </>
  ),
  zSend: createIcon('ZSend', <path d='M22 2 11 13M22 2l-7 20-4-9-9-4z' />),
  zClock: createIcon(
    'ZClock',
    <>
      <circle cx='12' cy='12' r='9' />
      <path d='M12 7v5l3 2' />
    </>
  ),
  zLayers: createIcon(
    'ZLayers',
    <>
      <path d='m12 3 9 5-9 5-9-5z' />
      <path d='m3 13 9 5 9-5' />
    </>
  ),
  zCoins: createIcon(
    'ZCoins',
    <>
      <circle cx='9' cy='9' r='6' />
      <path d='M15.5 9.5a6 6 0 1 1-6 6' />
    </>
  ),
  zUndo: createIcon(
    'ZUndo',
    <>
      <path d='M3 12a9 9 0 1 0 9-9' />
      <path d='M3 4v5h5' />
    </>
  ),
  zCheck: createIcon('ZCheck', <path d='m5 12 5 5 9-10' />),
  zExternal: createIcon(
    'ZExternal',
    <path d='M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5' />
  ),
  zShieldCheck: createIcon(
    'ZShieldCheck',
    <>
      <path d='M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z' />
      <path d='m9 12 2 2 4-4' />
    </>
  )
};

export type DesignIconName = keyof typeof DesignIcons;
