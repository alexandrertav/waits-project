# React Bits glass components

The official JavaScript and Tailwind variants of [Glass Surface](https://reactbits.dev/components/glass-surface) and [Glass Icons](https://reactbits.dev/components/glass-icons) are vendored from [React Bits revision `c58b18c20c0ef0e22a22b01fec3ae2ff59f5d5e3`](https://github.com/DavidHDev/react-bits/tree/c58b18c20c0ef0e22a22b01fec3ae2ff59f5d5e3/src/tailwind/Components). See [LICENSE.md](./LICENSE.md) for David Haz’s copyright and license notice.

Glass Surface accepts a WAITS tint and uses its frosted fallback when the explicit SVG renderer is unavailable. The WAITS navigation and toolbar place Glass Icons above a shared Glass Surface. They set `filterBackdrop={false}` and `webgl={false}`, which skips per-icon backdrop filters, displacement maps, and WebGL canvases. Glass Icons also supports Next.js links, native control attributes, visible labels inside the control, and changes to the reduced-motion preference.
