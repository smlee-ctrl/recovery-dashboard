#!/usr/bin/env bash
# Assembles index.html from src/ and data/. Run: ./build.sh
set -euo pipefail
cd "$(dirname "$0")"

hash10() { shasum "$1" | cut -c1-10; }

insert_marker() {
  local marker="$1" file="$2" src="$3"
  python3 - "$marker" "$file" "$src" <<'PY2'
import pathlib, sys
marker, dest, src = sys.argv[1], pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
text = dest.read_text()
needle = f"/*@@{marker}@@*/"
if needle not in text:
    raise SystemExit(f"missing marker {needle}")
dest.write_text(text.replace(needle, src.read_text(), 1))
PY2
}

{
  cat src/meta.html src/head.html
  printf '\n<style>\n'
  cat src/mindset.css src/dashboard.css
  printf '\n</style>\n'
  cat src/body.html
  printf '<script type="application/json" id="whoop">'
  cat data/starter.json
  printf '</script>\n'
  printf '<script src="config.js"></script>\n'
  printf '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js" integrity="sha384-0w2KAL2YHP6wKOkUDzkCDGgVvfmHnj02DHeQ6XcHOgTfFsGyonKOpShMH1x6nk9o" crossorigin="anonymous"></script>\n'
  printf '<script>\n'
  cat src/supabaseClient.js
  printf '</script>\n'
  printf '<script src="https://cdnjs.cloudflare.com/ajax/libs/d3/7.8.5/d3.min.js" integrity="sha384-su5kReKyYlIFrI62mbQRKXHzFobMa7BHp1cK6julLPbnYcCW9NIZKJiTODjLPeDh" crossorigin="anonymous"></script>\n'
  printf '<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js" integrity="sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG" crossorigin="anonymous"></script>\n'
  printf '<script>window.MyoOnboardImport = () => import("./src/onboard-react.js?v=%s"); window.MyoDashboardImport = () => import("./src/dashboard-react.js?v=%s");</script>\n' "$(hash10 src/onboard-react.js)" "$(hash10 src/dashboard-react.js)"
  printf '<script>\n'
  cat src/companion.js
  printf '\n'
  cat src/fx.js
  printf '\n'
  tmp="$(mktemp)"
  cp src/app.js "$tmp"
  insert_marker SESSION "$tmp" src/session.js
  insert_marker LAYOUT "$tmp" src/layout.js
  insert_marker PLAN "$tmp" src/plan.js
  insert_marker NSDASH "$tmp" src/nsdash.js
  insert_marker NOTES "$tmp" src/notes.js
  insert_marker YOU "$tmp" src/you.js
  insert_marker APPS "$tmp" src/apps.js
  insert_marker DESK "$tmp" src/desk.js
  insert_marker MEMORY "$tmp" src/memory.js
  insert_marker MOBILE "$tmp" src/mobile.js
  insert_marker MINDSET "$tmp" src/mindset.js
  insert_marker ONBOARD "$tmp" src/onboard.js
  cat "$tmp"
  rm "$tmp"
  printf '</script>\n'
  printf '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/","three-mesh-bvh":"https://cdn.jsdelivr.net/npm/three-mesh-bvh@0.8.3/build/index.module.js"}}</script>\n'
  printf '<script>\n'
  cat src/body/regionMap.js
  printf '</script>\n'
  printf '<script>window.MyoBody3DImport = () => import("./src/body/body3d.js?v=%s"); window.MyoBodyBytes = %s; window.MyoHead3DImport = () => import("./src/myo3d.js?v=%s"); window.MyoLiftImport = () => import("./src/lift.js?v=%s");</script>\n' \
    "$(hash10 src/body/body3d.js)" "$(wc -c < models/body.glb | tr -d ' ')" "$(hash10 src/myo3d.js)" "$(hash10 src/lift.js)"
} > index.html.tmp

{
  printf '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#282a25">\n<link rel="icon" href="assets/brand/myo-app-icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="assets/icons/icon-180.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<style>[hidden]{display:none!important}body{margin:0}</style>\n'
  cat index.html.tmp
  printf '</body>\n</html>\n'
} > index.html
rm index.html.tmp
rm -rf public
mkdir -p public
cp -a index.html config.js manifest.webmanifest privacy.html terms.html prd.html robots.txt sitemap.xml public/
cp -a assets models src public/
# Keep the lazy-loaded modules and onboarding bundle; the assembled page does not need the source fragments.
echo "Built index.html"
