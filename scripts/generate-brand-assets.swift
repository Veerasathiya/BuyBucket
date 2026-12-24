// Renders BuyBucket's app icon, Android adaptive icon layers, splash mark and favicon.
// The bag is the Ionicons "bag-handle" glyph used by the in-app <Logo />.
// Usage (macOS, from the project root):
//   swift scripts/generate-brand-assets.swift \
//     node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf assets/images
import CoreGraphics
import CoreText
import Foundation
import ImageIO

let fontURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outDir = URL(fileURLWithPath: CommandLine.arguments[2])
let sRGB = CGColorSpace(name: CGColorSpace.sRGB)!

func hex(_ value: String) -> CGColor {
  var v: UInt64 = 0
  Scanner(string: String(value.dropFirst())).scanHexInt64(&v)
  return CGColor(colorSpace: sRGB, components: [CGFloat((v >> 16) & 0xFF) / 255, CGFloat((v >> 8) & 0xFF) / 255, CGFloat(v & 0xFF) / 255, 1])!
}

let violet = hex("#5B3DF5"), violetLight = hex("#7356FF"), orange = hex("#FF7A1A"), white = hex("#FFFFFF")

guard let provider = CGDataProvider(url: fontURL as CFURL), let cgFont = CGFont(provider) else { fatalError("cannot load font") }

/// The glyph outline at `fontSize`, with the font's line metrics (all in points, y up, origin on the baseline).
func glyph(fontSize: CGFloat) -> (path: CGPath, ascent: CGFloat, descent: CGFloat, advance: CGFloat) {
  let font = CTFontCreateWithGraphicsFont(cgFont, fontSize, nil, nil)
  var chars: [UniChar] = [0xF15E] // bag-handle
  var glyphs: [CGGlyph] = [0]
  guard CTFontGetGlyphsForCharacters(font, &chars, &glyphs, 1), let path = CTFontCreatePathForGlyph(font, glyphs[0], nil) else { fatalError("glyph missing") }
  var advance = CGSize.zero
  CTFontGetAdvancesForGlyphs(font, .horizontal, &glyphs, &advance, 1)
  return (path, CTFontGetAscent(font), CTFontGetDescent(font), advance.width)
}

func canvas(_ size: Int) -> CGContext {
  let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0, space: sRGB, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ctx.setShouldAntialias(true)
  return ctx
}

func save(_ ctx: CGContext, _ name: String, opaque: Bool = false) {
  var image = ctx.makeImage()!
  if opaque { // App Store icons must not have an alpha channel.
    let flat = CGContext(data: nil, width: image.width, height: image.height, bitsPerComponent: 8, bytesPerRow: 0, space: sRGB, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    flat.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
    image = flat.makeImage()!
  }
  let dest = CGImageDestinationCreateWithURL(outDir.appendingPathComponent(name) as CFURL, "public.png" as CFString, 1, nil)!
  CGImageDestinationAddImage(dest, image, nil)
  guard CGImageDestinationFinalize(dest) else { fatalError("cannot write \(name)") }
  print("wrote \(name) \(image.width)x\(image.height)")
}

func circle(_ center: CGPoint, _ radius: CGFloat) -> CGRect {
  CGRect(x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2)
}

func brandGradient(_ ctx: CGContext, _ size: CGFloat) {
  let gradient = CGGradient(colorsSpace: sRGB, colors: [violet, violetLight] as CFArray, locations: [0, 1])!
  ctx.drawLinearGradient(gradient, start: CGPoint(x: 0, y: size), end: CGPoint(x: size, y: 0), options: [])
}

/// Bag centred by its outline, with the accent dot at its top-right corner. The dot is
/// separated from the bag by a transparent gap so it reads on any background.
func bagWithDot(_ ctx: CGContext, center: CGPoint, height: CGFloat, bag: CGColor, dot: CGColor) {
  let base = glyph(fontSize: 1000).path
  let box = base.boundingBoxOfPath
  let scale = height / box.height
  var transform = CGAffineTransform(translationX: center.x - box.midX * scale, y: center.y - box.midY * scale).scaledBy(x: scale, y: scale)
  let path = base.copy(using: &transform)!
  let bounds = path.boundingBoxOfPath
  let radius = height * 0.13, gap = height * 0.06
  let dotCenter = CGPoint(x: bounds.maxX - radius * 0.35, y: bounds.maxY - radius * 0.35)
  ctx.beginTransparencyLayer(auxiliaryInfo: nil)
  ctx.addPath(path)
  ctx.setFillColor(bag)
  ctx.fillPath()
  ctx.setBlendMode(.clear)
  ctx.fillEllipse(in: circle(dotCenter, radius + gap))
  ctx.setBlendMode(.normal)
  ctx.setFillColor(dot)
  ctx.fillEllipse(in: circle(dotCenter, radius))
  ctx.endTransparencyLayer()
}

/// The <Logo /> mark exactly as React Native draws it at `points` size, scaled by `scale` px/pt:
/// rounded square (radius 30%), glyph text at 60% centred by its line box, and a 22% accent dot
/// whose box sits 2pt outside the top-right corner with a border in the mark colour.
func logoMark(_ ctx: CGContext, origin: CGPoint, points: CGFloat, scale: CGFloat, mark: CGColor, glyphColor: CGColor) {
  let m = points * scale
  ctx.addPath(CGPath(roundedRect: CGRect(x: origin.x, y: origin.y, width: m, height: m), cornerWidth: m * 0.3, cornerHeight: m * 0.3, transform: nil))
  ctx.setFillColor(mark)
  ctx.fillPath()

  let g = glyph(fontSize: points * 0.6 * scale)
  let lineHeight = g.ascent + g.descent
  let baseline = CGPoint(x: origin.x + (m - g.advance) / 2, y: origin.y + (m - lineHeight) / 2 + g.descent)
  var transform = CGAffineTransform(translationX: baseline.x, y: baseline.y)
  ctx.addPath(g.path.copy(using: &transform)!)
  ctx.setFillColor(glyphColor)
  ctx.fillPath()

  let d = points * 0.22 * scale, border = max(1.5, points * 0.05) * scale, overflow = 2 * scale
  let dotBox = CGRect(x: origin.x + m + overflow - d, y: origin.y + m + overflow - d, width: d, height: d)
  ctx.setFillColor(mark)
  ctx.fillEllipse(in: dotBox)
  ctx.setFillColor(orange)
  ctx.fillEllipse(in: dotBox.insetBy(dx: border, dy: border))
}

let S: CGFloat = 1024

// iOS / default icon: full-bleed and opaque (the OS applies the mask).
var ctx = canvas(1024)
brandGradient(ctx, S)
bagWithDot(ctx, center: CGPoint(x: S / 2, y: S / 2), height: S * 0.5, bag: white, dot: orange)
save(ctx, "icon.png", opaque: true)

// Android adaptive icon: layers of the same size; artwork inside the 66/108 safe zone.
ctx = canvas(1024)
brandGradient(ctx, S)
save(ctx, "android-icon-background.png", opaque: true)
ctx = canvas(1024)
bagWithDot(ctx, center: CGPoint(x: S / 2, y: S / 2), height: S * 0.36, bag: white, dot: orange)
save(ctx, "android-icon-foreground.png")
ctx = canvas(1024)
bagWithDot(ctx, center: CGPoint(x: S / 2, y: S / 2), height: S * 0.36, bag: white, dot: white)
save(ctx, "android-icon-monochrome.png")

// Splash: the inverse mark as <AnimatedSplash /> first draws it (66pt), plus its 2pt dot overflow
// on every side so the mark stays centred. Shown at imageWidth 70 (66 + 2 * 2).
let splashPoints: CGFloat = 66
let splashScale = S / (splashPoints + 4)
ctx = canvas(1024)
logoMark(ctx, origin: CGPoint(x: 2 * splashScale, y: 2 * splashScale), points: splashPoints, scale: splashScale, mark: white, glyphColor: violet)
save(ctx, "splash-icon.png")

// Favicon: the regular mark at 44pt in a 48px square.
ctx = canvas(48)
logoMark(ctx, origin: CGPoint(x: 2, y: 2), points: 44, scale: 1, mark: violet, glyphColor: white)
save(ctx, "favicon.png")
