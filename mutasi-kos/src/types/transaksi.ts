export type TipeTransaksi = 'masuk' | 'keluar';

export type KategoriKos = string;

export interface Transaksi {
  id: string;
  tanggal: string; // YYYY-MM-DD
  jam: string; // HH:mm
  keterangan: string;
  kategori: KategoriKos;
  tipe: TipeTransaksi;
  nominal: number;
  saldo_akhir: number;
  bukti_uri?: string;
}
