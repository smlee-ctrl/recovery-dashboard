#!/usr/bin/env bash
# Assembles index.html from src/ and data/. Run: ./build.sh
# The page works in two places: inside Claude (saves through Claude) and on Vercel
# (saves to Supabase with Google sign-in, configured in config.js).
set -euo pipefail
cd "$(dirname "$0")"
{
  cat src/head.html
  printf '<style>\n'; cat src/cns.css; printf '</style>\n'
  cat src/cns.html src/body.html
  # The public page starts with no one's health data: data/starter.json is an empty WHOOP table.
  # (data/whoop.json, the owner's own export, stays on this machine; import it from Connections instead.)
  printf '<script type="application/json" id="whoop">'; cat data/starter.json; printf '</script>\n'
  printf '<script src="config.js"></script>\n'
  printf '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>\n'
  printf '<script src="https://cdnjs.cloudflare.com/ajax/libs/d3/7.8.5/d3.min.js"></script>\n'
  printf '<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>\n'
  printf '<script>\n'; cat src/fx.js; printf '\n'; sed -e '/\/\*@@SESSION@@\*\//r src/session.js' -e '/\/\*@@SESSION@@\*\//d' src/app.js; printf '\n'; cat src/cns.js; printf '</script>\n'
  # 3D body (three.js from jsDelivr); the 2D figure in fx.js stays as the fallback until this loads
  printf '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/","three-mesh-bvh":"https://cdn.jsdelivr.net/npm/three-mesh-bvh@0.8.3/build/index.module.js"}}</script>\n'
  printf '<script>\n'; cat src/body/regionMap.js; printf '</script>\n'
  # body3d.js is served as its own file and imported only when the tile nears the screen; the hash busts caches
  printf '<script>window.MyoBody3DImport = () => import("./src/body/body3d.js?v=%s"); window.MyoBodyBytes = %s; window.MyoHead3DImport = () => import("./src/myo3d.js?v=%s");</script>\n' "$(shasum src/body/body3d.js | cut -c1-10)" "$(wc -c < models/body.glb | tr -d ' ')" "$(shasum src/myo3d.js | cut -c1-10)"
} > index.html.tmp
# head.html starts mid-document (artifact style); give the standalone page a full shell
{ printf '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#282a25">\n<link rel="apple-touch-icon" href="assets/icons/icon-180.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<style>[hidden]{display:none!important}body{margin:0}</style>\n</head>\n<body>\n'; cat index.html.tmp; printf '</body>\n</html>\n'; } > index.html
rm index.html.tmp
echo "Built index.html"
