# Anga Orchards

Website for Anga Orchards, grower and exporter of Jardalu and Dudhiya Malda mangoes from Bhagalpur, Bihar.

Plain HTML, CSS and JavaScript. No build step and no dependencies.

## Run it

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
```

## Before going live

- Set `CONTACT.email` and `CONTACT.whatsapp` at the top of `main.js`. Until an email is set, the enquiry form validates but sends nothing.
- Replace every bracketed placeholder in `index.html` (search for `class="todo"`): grade spec, pack-house, airport, packing, MOQ, terms, payment, IEC, RCMC, FSSAI, GI user number, legal entity.
- The orchard and crate pictures are illustrations standing in for photos. Swap the two SVGs in the `orchard-art` block for `<img>` tags when photos are ready.

## Files

- `index.html` holds the markup and inline SVG artwork
- `styles.css` holds the design tokens, layout and looping animations
- `main.js` drives the scroll and pointer motion, the marquee and the enquiry form
- `favicon.svg` is the logo mark on the app-icon tile
