/**
 * 館内掲示用のQRコードSVGを生成します。
 * 使い方: npm run qr
 */
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const { exhibits } = require('../server/data/seed');

const OUTPUT_DIR = path.join(__dirname, '..', 'client', 'assets', 'qr');
const COLOR = '#0c0b09';

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  for (const exhibit of exhibits) {
    const filename = `${exhibit.id}.svg`;
    const svg = await QRCode.toString(exhibit.qrCode, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 512,
      color: {
        dark: COLOR,
        light: '#ffffff'
      }
    });
    fs.writeFileSync(path.join(OUTPUT_DIR, filename), svg, 'utf8');
    console.log(`generated client/assets/qr/${filename}  (${exhibit.qrCode})`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
