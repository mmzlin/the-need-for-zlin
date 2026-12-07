#!/bin/bash
# Značka pro web, Play a úvodní obrazovku. Spouští se z kořene projektu: bash scripts/render-brand.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/assets/web"
mkdir -p "$ROOT/assets" "$WEB"
FONTB="/System/Library/Fonts/Supplemental/Arial Bold.ttf"
FONTU="/Library/Fonts/Arial Unicode.ttf"

magick -size 1024x1024 xc:'#b5492b' \
  -fill '#9a3e25' -draw "ellipse 512,760 280,22 0,360" \
  -fill '#ffffff' -draw "roundrectangle 300,400 590,545 46,46" \
  -draw "roundrectangle 155,500 880,695 100,100" \
  -fill '#f0d9b8' -draw "roundrectangle 345,432 555,520 22,22" \
  -fill '#6b2418' -draw "roundrectangle 196,575 232,612 8,8" \
  -fill '#ffe2b0' -draw "circle 830,575 830,594" \
  -fill '#2a2622' -draw "circle 315,695 315,785" \
  -draw "circle 755,695 755,785" \
  -fill '#ece8df' -draw "circle 315,695 315,728" \
  -draw "circle 755,695 755,728" \
  -fill '#ece8df' -draw "roundrectangle 160,800 864,846 16,16" \
  PNG32:"$ROOT/assets/icon-only.png"

magick "$ROOT/assets/icon-only.png" -resize 192x192 PNG32:"$WEB/icon-192.png"
magick "$ROOT/assets/icon-only.png" -resize 512x512 PNG32:"$WEB/icon-512.png"
magick "$ROOT/assets/icon-only.png" -resize 512x512 PNG32:"$WEB/icon-maskable-512.png"
magick "$ROOT/assets/icon-only.png" -resize 180x180 PNG32:"$WEB/apple-touch-icon.png"

magick -size 1024x500 xc:'#ece8df' \
  \( "$ROOT/assets/icon-only.png" -resize 360x360 \) -geometry +70+70 -composite \
  -font "$FONTB" -fill '#2a2622' -pointsize 52 -gravity NorthWest -annotate +470+175 'the need for zlin' \
  -font "$FONTU" -fill '#b5492b' -pointsize 30 -annotate +470+255 '1. etapa · Jižní svahy' \
  -fill '#6b645b' -pointsize 24 -annotate +470+310 'Závod z Okružní do centra Zlína' \
  PNG32:"$ROOT/assets/feature-graphic.png"

magick -size 2732x2732 xc:'#ece8df' \
  \( "$ROOT/assets/icon-only.png" -resize 980x980 \) -gravity center -geometry +0-160 -composite \
  -font "$FONTB" -fill '#2a2622' -pointsize 108 -gravity center -annotate +0+560 'the need for zlin' \
  -font "$FONTU" -fill '#b5492b' -pointsize 48 -annotate +0+680 'Jižní svahy' \
  PNG32:"$ROOT/assets/splash.png"

magick identify -format '%f %wx%h %[channels] alpha=%[opaque]\n' \
  "$ROOT/assets/icon-only.png" \
  "$WEB/icon-192.png" \
  "$WEB/icon-512.png" \
  "$WEB/icon-maskable-512.png" \
  "$WEB/apple-touch-icon.png" \
  "$ROOT/assets/feature-graphic.png" \
  "$ROOT/assets/splash.png"
