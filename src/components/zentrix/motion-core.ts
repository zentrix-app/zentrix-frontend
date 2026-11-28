'use client';

import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);
gsap.defaults({ ease: 'power3.out', duration: 0.6 });

export const MOTION_OK = '(prefers-reduced-motion: no-preference)';

export { gsap, useGSAP };
