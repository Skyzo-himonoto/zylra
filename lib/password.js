// Password sementara yang mudah dibacakan (tanpa karakter yang mirip: 0/O, 1/l/I).
import { randomBytes } from "crypto";
const HURUF = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function passwordSementara(panjang = 10) {
  return Array.from(randomBytes(panjang), (b) => HURUF[b % HURUF.length]).join("");
}
