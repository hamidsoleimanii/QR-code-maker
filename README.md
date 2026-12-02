# Fieldwork — QR Code Workshop

A redesigned, responsive QR-code creator built with semantic HTML, CSS and vanilla JavaScript.

## Live Demo

Try the application:
[Fieldwork — QR Code Workshop](https://chimerical-beignet-0dbe9a.netlify.app)

## Preview

![Fieldwork QR Code Workshop](app-preview.png)

## Design direction
The previous neon glass-card aesthetic has been replaced with a warm editorial / print-workshop direction: paper-like surfaces, ink typography, restrained orange accents, fine rules, a small amount of grain, and deliberately composed spacing. Motion is used as detail rather than decoration.

## Features
- Create QR codes for websites, plain text, Wi-Fi networks, email drafts and phone numbers.
- Change foreground and background colours.
- Choose output resolution (256, 384, 512 or 768 px) and error-correction level.
- Download PNG, copy encoded content, or print a clean QR sheet.
- Responsive layout, keyboard support, accessible labels and reduced-motion handling.
- QR generation runs locally in the browser; there is no app backend.

## Run
Keep `index.html`, `styles.css` and `script.js` in the same folder and open `index.html` in a modern browser. The QRCode.js library and web fonts are loaded from CDNs, so the first load needs an internet connection.

## Notes
- Wi-Fi QR codes use the common `WIFI:` payload format. Device support can vary by camera/scanner.
- QR code generation is performed by QRCode.js. This build exports PNG, not SVG.
- If you want fully offline use, download the QRCode.js library and font files and serve them locally.
