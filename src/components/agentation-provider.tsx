'use client';

import React from 'react';
import { Agentation } from 'agentation';

export function AgentationProvider() {
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return <Agentation />;
}
