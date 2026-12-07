/**
 * Mock minimal react-native-reanimated untuk Jest (Orang 1, Minggu 5).
 *
 * Mock resmi `react-native-reanimated/mock` (v4.7) tetap memanggil inisialisasi native
 * (`setCSSEventHandler`) yang gagal di preset jest-expo. Mock ini hanya mencakup API yang
 * dipakai aplikasi; animasi langsung bernilai akhir sehingga test deterministik.
 */
const React = require('react');
const { View, Text, Image } = require('react-native');

const passthrough = (Component) =>
  React.forwardRef(({ entering: _e, exiting: _x, layout: _l, ...props }, ref) =>
    React.createElement(Component, { ...props, ref }),
  );

// Builder layout animation yang bisa dirantai: FadeInDown.delay(40).duration(250)
const layoutAnimation = () => {
  const builder = {};
  for (const m of ['delay', 'duration', 'springify', 'damping', 'reduceMotion', 'easing']) {
    builder[m] = () => builder;
  }
  return builder;
};

function useSharedValue(initial) {
  const ref = React.useRef(null);
  if (ref.current === null) {
    const sv = { value: initial };
    sv.get = () => sv.value;
    sv.set = (v) => {
      sv.value = typeof v === 'function' ? v(sv.value) : v;
    };
    ref.current = sv;
  }
  return ref.current;
}

const Animated = {
  View: passthrough(View),
  Text: passthrough(Text),
  Image: passthrough(Image),
  createAnimatedComponent: passthrough,
};

module.exports = {
  __esModule: true,
  default: Animated,
  ...Animated,
  useSharedValue,
  useAnimatedStyle: (fn) => fn(),
  useReducedMotion: () => false,
  withTiming: (toValue) => toValue,
  withRepeat: (animation) => animation,
  cancelAnimation: () => {},
  // Tanpa interpolasi: kembalikan warna ujung terdekat (cukup untuk test).
  interpolateColor: (value, input, output) =>
    value >= input[input.length - 1] ? output[output.length - 1] : output[0],
  Easing: { inOut: () => (t) => t, ease: (t) => t, linear: (t) => t },
  FadeIn: layoutAnimation(),
  FadeInDown: layoutAnimation(),
};
