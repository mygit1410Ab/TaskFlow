import { Platform } from 'react-native';

// Design calls for Instrument Sans (body/UI) + IBM Plex Mono (labels, timestamps,
// mono accents). The font files aren't bundled yet - see README "Fonts" section -
// so these fall back to the platform default until they're dropped into
// assets/fonts and linked.
export const fontFamily = {
  sans: Platform.select({ ios: 'Instrument Sans', android: 'InstrumentSans-Regular', default: 'System' }),
  sansMedium: Platform.select({ ios: 'Instrument Sans Medium', android: 'InstrumentSans-Medium', default: 'System' }),
  sansSemibold: Platform.select({ ios: 'Instrument Sans SemiBold', android: 'InstrumentSans-SemiBold', default: 'System' }),
  mono: Platform.select({ ios: 'IBM Plex Mono', android: 'IBMPlexMono-Regular', default: 'monospace' }),
};

export const typeScale = {
  display: { fontSize: 38, lineHeight: 39, fontFamily: fontFamily.sansSemibold },
  title: { fontSize: 27, lineHeight: 33, fontFamily: fontFamily.sansSemibold },
  headline: { fontSize: 22, lineHeight: 27, fontFamily: fontFamily.sansSemibold },
  body: { fontSize: 15.5, lineHeight: 21, fontFamily: fontFamily.sans },
  bodyMedium: { fontSize: 15, lineHeight: 20, fontFamily: fontFamily.sansMedium },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: fontFamily.sans },
  label: { fontSize: 10, lineHeight: 13, letterSpacing: 1, fontFamily: fontFamily.mono, textTransform: 'uppercase' as const },
  mono: { fontSize: 11, lineHeight: 15, fontFamily: fontFamily.mono },
};
