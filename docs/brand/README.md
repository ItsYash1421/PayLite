# GenzPay brand

![GenzPay mark](genzpay-mark.png)

The mark is a G whose crossbar turns into a send arrow, with one cyan dot where the money lands. It was picked from three options drawn in Figma (page "Wallet app", frame "Logo explorations").

## Files

| File | Use |
| --- | --- |
| `genzpay-mark.svg` | Rounded tile, the default mark |
| `genzpay-icon.svg` | Full-bleed square for app stores and the iOS icon (iOS rounds the corners itself) |
| `genzpay-wordmark.svg` | Mark with the GenzPay name, for docs and headers |
| `genzpay-mark.png` | 512 px render of the mark |

In the wallet app the mark is drawn by `LogoMark` in `src/components/ui/Logo.tsx`, which reads the theme tokens so it follows light and dark mode.

## Colours

| Token | Light | Use |
| --- | --- | --- |
| `mark` | `#002E6E` | Tile and wordmark |
| `onMark` | `#FFFFFF` | The G and arrow |
| `accent` | `#00B9F1` | The dot only |

## Rendered assets

The iOS icon set (`ios/GenzPay/Images.xcassets/AppIcon.appiconset`), the launch mark (`LaunchMark.imageset`) and the Android `mipmap-*` launcher icons were rendered from these SVGs. To change the logo, edit the SVGs and render the PNGs again at the sizes already in those folders.
