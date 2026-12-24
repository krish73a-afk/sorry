GITHUB PAGES DEPLOYMENT — VERSION 12

Upload the CONTENTS of this folder to the root of your GitHub Pages repository, replacing the old files. Keep the assets folder and builder3d.js in the root layout.

The original Three.js 3D builder is retained. The Three.js import URLs now use unpkg instead of jsDelivr, and the loading overlay reports an actual startup error instead of spinning forever.

The 3D engine still needs an internet connection to download Three.js from unpkg. The website files and block textures are local.
