# Aam

A one-page site about the Indian mango season. A mango hangs on the page and ripens as you scroll: green in April, gold by June, then cut open. Below it, a season chart of eight varieties and a list of ways to eat them.

Plain HTML, CSS and JavaScript. No build step and no dependencies.

## Run it

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Files

- `index.html` holds the markup and the mango, drawn as inline SVG
- `styles.css` holds layout, type and the looping animations
- `main.js` drives the scroll-linked ripening, the variety picker and the marquee
