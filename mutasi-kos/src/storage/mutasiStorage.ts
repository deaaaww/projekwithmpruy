import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaksi } from '../types/transaksi';

const STORAGE_KEY = 'riwayat_mutasi_kos_v1';
const KATEGORI_KEY = 'kategori_mutasi_kos_v1';

export const KATEGORI_DEFAULT: string[] = [
  'Makan',
  'Bayar Kos',
  'Laundry',
  'Kuota',
  'Jajan',
  'Kiriman / Gaji',
  'Lainnya',
];

export function hitungSaldoBerjalan(items: Transaksi[]): Transaksi[] {
  const kronologis = [...items].sort((a, b) =>
    `${a.tanggal} ${a.jam}`.localeCompare(`${b.tanggal} ${b.jam}`)
  );

  let saldo = 0;
  const terhitung = kronologis.map((trx) => {
    saldo = trx.tipe === 'masuk' ? saldo + trx.nominal : saldo - trx.nominal;
    return { ...trx, saldo_akhir: saldo };
  });

  return terhitung.reverse();
}

export async function ambilMutasi(): Promise<Transaksi[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Transaksi[];
    return hitungSaldoBerjalan(parsed);
  } catch {
    return [];
  }
}

export async function simpanMutasi(items: Transaksi[]): Promise<Transaksi[]> {
  const terhitung = hitungSaldoBerjalan(items);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(terhitung));
  return terhitung;
}

export async function ambilKategori(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(KATEGORI_KEY);
  if (!raw) return KATEGORI_DEFAULT;
  try {
    const parsed = JSON.parse(raw) as string[];
    return parsed.length > 0 ? parsed : KATEGORI_DEFAULT;
  } catch {
    return KATEGORI_DEFAULT;
  }
}

export async function simpanKategori(daftar: string[]): Promise<void> {
  await AsyncStorage.setItem(KATEGORI_KEY, JSON.stringify(daftar));
}
