# Love Letter Portrait

"I love you" written exactly 7,000 times, in 64 languages. Zoom out and the words become a photo.

Try it live: https://developerpreetiverma.github.io/love-letter-portrait/

Made by [@commerce2coding](https://www.instagram.com/commerce2coding/) with Three.js and Vite.

## Run it

You need [Node.js](https://nodejs.org/) 20 or newer.

    npm install
    npm run dev      # http://localhost:5306
    npm run build    # static site in dist/, works on any static host

## Play with it

Click **Use a photo** to write the letter for someone. The photo stays in your browser and is never uploaded. Move the cursor to bring back the colours and see which language each word is. Scroll to zoom into the words.

The background removal uses the MediaPipe selfie model. It is copied from `node_modules` when you start or build the project and served locally.

| To change | Look in |
| --- | --- |
| Languages | `src/phrases.js` |
| Number of words and page size | `src/letter.js` |
| Contrast and framing of the photo | `src/picture.js` |
| Camera, colours, captions | `src/main.js` |
| Sample portrait | `src/demo.js` |

## Credit

The idea came from a reel by [@arpita_techai](https://www.instagram.com/arpita_techai/). The code and artwork here were written separately.
