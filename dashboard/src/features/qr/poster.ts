import QRCode from "qrcode";
import { qrColors } from "./qr-colors";

const WIDTH = 1080;
const HEIGHT = 1480;
const BAND = 220;
const QR_SIZE = 720;
const FONT = "Inter, system-ui, sans-serif";

type PosterInput = {
  payload: string;
  merchantName: string;
  paymentAddress: string;
};

export async function downloadQrPoster({ payload, merchantName, paymentAddress }: PosterInput, fileName: string) {
  const colors = qrColors();
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }
  context.fillStyle = colors.paper;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = colors.band;
  context.fillRect(0, 0, WIDTH, BAND);
  context.textAlign = "center";
  context.fillStyle = colors.bandText;
  context.font = `700 64px ${FONT}`;
  context.fillText("GenzPay", WIDTH / 2, 118);
  context.fillStyle = colors.bandMuted;
  context.font = `400 32px ${FONT}`;
  context.fillText("Scan and pay with any GenzPay wallet", WIDTH / 2, 172);

  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, payload, {
    width: QR_SIZE,
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: colors.ink, light: colors.paper },
  });
  context.drawImage(qr, (WIDTH - QR_SIZE) / 2, BAND + 110);

  context.fillStyle = colors.ink;
  context.font = `600 52px ${FONT}`;
  context.fillText(merchantName, WIDTH / 2, BAND + QR_SIZE + 220);
  context.fillStyle = colors.chipText;
  context.font = `500 36px ${FONT}`;
  context.fillText(paymentAddress, WIDTH / 2, BAND + QR_SIZE + 290);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = fileName;
  link.click();
}
