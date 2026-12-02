// A small code-drawn pixel icon (art-src/ui/reactIcons.js, built into
// public/assets/icons/ui/) shown inline with text in place of an emoji.
// The art is 8x8 and shown at 16px, so each pixel stays a crisp 2x2 block.
// `alt` is read out by screen readers; leave it empty when the text next to
// the icon already says the same thing.
const PixelIcon = ({ name, alt = '', size = 16 }) => (
  <img
    className="pixel-icon"
    src={`${import.meta.env.BASE_URL}assets/icons/ui/${name}.png`}
    width={size}
    height={size}
    alt={alt}
    aria-hidden={alt ? undefined : true}
  />
);

export default PixelIcon;
