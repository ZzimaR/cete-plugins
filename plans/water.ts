// The host displays the result as an image mask. No SVG markup enters its document.
const paths = '<path d="M-14 2q3.5-3 7 0t7 0 7 0 7 0 7 0 7 0 7 0 7 0V34H-14Z"/>' +
  '<path d="M-14 3q3.5 3 7 0t7 0 7 0 7 0 7 0 7 0 7 0V34H-14Z"/>'
const water = (motion: boolean) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><style>' +
  'g{transform:translateY(calc(84% - {{percent}}% * .84))}' +
  (motion ? '@media(prefers-reduced-motion:no-preference){g{animation:rise .32s ease-out backwards}' +
    'path{animation:drift 2.4s linear infinite}path:last-child{animation-direction:reverse;animation-duration:3.2s}' +
    '@keyframes rise{from{transform:translateY(100%)}}@keyframes drift{to{transform:translateX(14px)}}}' : '') +
  '</style><g>' + paths + '</g></svg>'

export const waterBadge = { image: water(true), staticImage: water(false) }
