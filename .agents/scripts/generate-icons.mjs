import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../../public");

const iconSvg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="24" fill="#171717"/>
  <path d="M50.4 78.5a75.1 75.1 0 0 0-28.5 6.9l24.2-65.7c.7-2 1.9-3.2 3.4-3.2h29c1.5 0 2.7 1.2 3.4 3.2l24.2 65.7s-11.6-7-28.5-7L67 45.5c-.4-1.7-1.6-2.8-2.9-2.8-1.3 0-2.5 1.1-2.9 2.7L50.4 78.5Z" fill="white"/>
</svg>`;

const maskableSvg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="24" fill="#171717"/>
  <path d="M50.4 78.5a75.1 75.1 0 0 0-28.5 6.9l24.2-65.7c.7-2 1.9-3.2 3.4-3.2h29c1.5 0 2.7 1.2 3.4 3.2l24.2 65.7s-11.6-7-28.5-7L67 45.5c-.4-1.7-1.6-2.8-2.9-2.8-1.3 0-2.5 1.1-2.9 2.7L50.4 78.5Z" fill="white"/>
</svg>`;

async function generate() {
  await sharp(Buffer.from(iconSvg(192))).resize(192, 192).png().toFile(path.join(publicDir, "icon-192.png"));
  console.log("icon-192.png created");

  await sharp(Buffer.from(iconSvg(512))).resize(512, 512).png().toFile(path.join(publicDir, "icon-512.png"));
  console.log("icon-512.png created");

  await sharp(Buffer.from(maskableSvg(512))).resize(512, 512).png().toFile(path.join(publicDir, "icon-maskable.png"));
  console.log("icon-maskable.png created");
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
