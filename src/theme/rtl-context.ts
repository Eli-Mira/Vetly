import React, { createContext, useContext } from 'react';
import type { Language } from '../i18n/translations';

export interface AppRtlState {
  isRTL: boolean;
  lang: Language;
}

export const AppRtlContext = createContext<AppRtlState>({
  isRTL: false,
  lang: 'en',
});

export function useAppRtl(): AppRtlState {
  return useContext(AppRtlContext);
}
