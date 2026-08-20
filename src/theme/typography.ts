import { Platform } from 'react-native';

// Instrument Sans (UI) is bundled as a single variable font (Regular/Medium/
// SemiBold/Bold instances selected via `fontWeight`, not separate family
// names) - see android/app/src/main/assets/fonts and ios/TaskFlow/Fonts.
// IBM Plex Mono (labels/mono accents) is bundled at its Regular static
// weight only, since that's the only weight this app actually uses.
//
// Android loads these by filename from assets/fonts automatically. iOS
// still needs the files added to the Xcode project's "Copy Bundle
// Resources" build phase (a manual step, see README "Fonts") for the
// Info.plist UIAppFonts entries to actually resolve - until then iOS falls
// back to the platform default font, same as both platforms did before
// these were bundled.
export const fontFamily = {
  sans: Platform.select({ ios: 'Instrument Sans', android: 'InstrumentSans', default: 'System' }),
  mono: Platform.select({ ios: 'IBM Plex Mono', android: 'IBMPlexMono-Regular', default: 'monospace' }),
};

export const typeScale = {
  display: { fontSize: 38, lineHeight: 39, fontFamily: fontFamily.sans, fontWeight: '600' as const },
  title: { fontSize: 27, lineHeight: 33, fontFamily: fontFamily.sans, fontWeight: '600' as const },
  headline: { fontSize: 22, lineHeight: 27, fontFamily: fontFamily.sans, fontWeight: '600' as const },
  body: { fontSize: 15.5, lineHeight: 21, fontFamily: fontFamily.sans, fontWeight: '400' as const },
  bodyMedium: { fontSize: 15, lineHeight: 20, fontFamily: fontFamily.sans, fontWeight: '500' as const },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: fontFamily.sans, fontWeight: '400' as const },
  label: { fontSize: 10, lineHeight: 13, letterSpacing: 1, fontFamily: fontFamily.mono, textTransform: 'uppercase' as const },
  mono: { fontSize: 11, lineHeight: 15, fontFamily: fontFamily.mono },
};
