import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import { Transaksi } from '../types/transaksi';

export async function eksporMutasiKeExcel(items: Transaksi[]): Promise<void> {
  const kronologis = [...items].sort((a, b) =>
    `${a.tanggal} ${a.jam}`.localeCompare(`${b.tanggal} ${b.jam}`)
  );

  let totalMasuk = 0;
  let totalKeluar = 0;

  const rows = kronologis.map((trx) => {
    const masuk = trx.tipe === 'masuk' ? trx.nominal : 0;
    const keluar = trx.tipe === 'keluar' ? trx.nominal : 0;
    totalMasuk += masuk;
    totalKeluar += keluar;

    return {
      Tanggal: trx.tanggal,
      Jam: trx.jam,
      Keterangan: trx.keterangan,
      Kategori: trx.kategori,
      'Uang Masuk': masuk,
      'Uang Keluar': keluar,
      Saldo: trx.saldo_akhir,
    };
  });

  const saldoAkhir = totalMasuk - totalKeluar;
  rows.push({
    Tanggal: '',
    Jam: '',
    Keterangan: 'TOTAL',
    Kategori: '',
    'Uang Masuk': totalMasuk,
    'Uang Keluar': totalKeluar,
    Saldo: saldoAkhir,
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Mutasi Kos');

  const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
  const fileUri = `${FileSystem.cacheDirectory}mutasi-kos.xlsx`;

  await FileSystem.writeAsStringAsync(fileUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const bisaShare = await Sharing.isAvailableAsync();
  if (bisaShare) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: 'Bagikan Mutasi Kos (.xlsx)',
    });
  }
}
