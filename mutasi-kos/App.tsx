import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  ambilKategori,
  ambilMutasi,
  simpanKategori,
  simpanMutasi,
} from './src/storage/mutasiStorage';
import { eksporMutasiKeExcel } from './src/exporters/exportExcel';
import { TipeTransaksi, Transaksi } from './src/types/transaksi';

function formatRupiah(angka: number): string {
  return `Rp ${angka.toLocaleString('id-ID')}`;
}

export default function App() {
  const [mutasi, setMutasi] = useState<Transaksi[]>([]);
  const [kategoriList, setKategoriList] = useState<string[]>([]);
  const [kategori, setKategori] = useState<string>('Makan');
  const [kategoriBaru, setKategoriBaru] = useState('');
  const [tipe, setTipe] = useState<TipeTransaksi>('keluar');
  const [keterangan, setKeterangan] = useState('');
  const [nominalText, setNominalText] = useState('');
  const [buktiUri, setBuktiUri] = useState<string | undefined>(undefined);

  useEffect(() => {
    ambilMutasi().then(setMutasi);
    ambilKategori().then((daftar) => {
      setKategoriList(daftar);
      if (daftar.length > 0) {
        setKategori(daftar[0]);
      }
    });
  }, []);

  const saldoTerakhir = useMemo(() => {
    return mutasi.length > 0 ? mutasi[0].saldo_akhir : 0;
  }, [mutasi]);

  async function tambahKategoriBaru(namaInput?: string) {
    const bersih = (namaInput ?? kategoriBaru).trim();
    if (!bersih) return kategori;

    const sudahAda = kategoriList.find(
      (k) => k.toLowerCase() === bersih.toLowerCase()
    );
    const finalKategori = sudahAda ?? bersih;

    if (!sudahAda) {
      const updated = [...kategoriList, bersih];
      setKategoriList(updated);
      await simpanKategori(updated);
    }

    setKategori(finalKategori);
    setKategoriBaru('');
    return finalKategori;
  }

  async function ambilFotoStruk() {
    const izin = await ImagePicker.requestCameraPermissionsAsync();
    if (!izin.granted) {
      Alert.alert('Izin ditolak', 'Aktifkan izin kamera untuk memotret struk.');
      return;
    }

    const hasil = await ImagePicker.launchCameraAsync({ quality: 0.6 });
    if (!hasil.canceled && hasil.assets.length > 0) {
      setBuktiUri(hasil.assets[0].uri);
    }
  }

  async function tambahTransaksi() {
    const nominal = Number(nominalText.replace(/[^0-9]/g, ''));
    if (!keterangan.trim() || !nominal || nominal <= 0) {
      Alert.alert('Data belum lengkap', 'Isi keterangan dan nominal yang valid.');
      return;
    }

    const kategoriFinal = kategoriBaru.trim()
      ? await tambahKategoriBaru(kategoriBaru)
      : kategori;

    const now = new Date();
    const tanggal = now.toISOString().slice(0, 10);
    const jam = now.toTimeString().slice(0, 5);

    const baru: Transaksi = {
      id: `${Date.now()}`,
      tanggal,
      jam,
      keterangan: keterangan.trim(),
      kategori: kategoriFinal,
      tipe,
      nominal,
      saldo_akhir: 0,
      bukti_uri: buktiUri,
    };

    const updated = await simpanMutasi([...mutasi, baru]);
    setMutasi(updated);
    setKeterangan('');
    setNominalText('');
    setBuktiUri(undefined);
  }

  async function handleExport() {
    if (mutasi.length === 0) {
      Alert.alert('Kosong', 'Belum ada transaksi untuk diekspor.');
      return;
    }
    try {
      await eksporMutasiKeExcel(mutasi);
    } catch {
      Alert.alert('Gagal ekspor', 'File Excel tidak dapat dibuat.');
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.saldoCard}>
        <Text style={styles.saldoLabel}>Saldo Mutasi Anak Kos</Text>
        <Text style={styles.saldoValue}>{formatRupiah(saldoTerakhir)}</Text>
        <TouchableOpacity style={styles.exportBtn} onPress={handleExport}>
          <Text style={styles.exportText}>Ekspor Excel (.xlsx)</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.formCard}>
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.tipeBtn, tipe === 'keluar' && styles.tipeKeluarActive]}
            onPress={() => setTipe('keluar')}
          >
            <Text style={styles.btnText}>Keluar (-)</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tipeBtn, tipe === 'masuk' && styles.tipeMasukActive]}
            onPress={() => setTipe('masuk')}
          >
            <Text style={styles.btnText}>Masuk (+)</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Keterangan (misal: Makan siang warteg)"
          value={keterangan}
          onChangeText={setKeterangan}
        />

        <TextInput
          style={styles.input}
          placeholder="Nominal (misal: 18000)"
          keyboardType="numeric"
          value={nominalText}
          onChangeText={setNominalText}
        />

        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Kategori baru (misal: Galon)"
            value={kategoriBaru}
            onChangeText={setKategoriBaru}
          />
          <TouchableOpacity
            style={styles.kameraBtn}
            onPress={() => tambahKategoriBaru()}
          >
            <Text style={styles.btnText}>+ Kategori</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.kategoriRow}>
          {kategoriList.map((item) => (
            <TouchableOpacity
              key={item}
              style={[styles.chip, kategori === item && styles.chipActive]}
              onPress={() => setKategori(item)}
            >
              <Text
                style={[styles.chipText, kategori === item && styles.chipTextActive]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.row}>
          <TouchableOpacity style={styles.kameraBtn} onPress={ambilFotoStruk}>
            <Text style={styles.btnText}>
              {buktiUri ? 'Ganti Struk' : 'Foto Struk'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.simpanBtn} onPress={tambahTransaksi}>
            <Text style={styles.btnText}>Simpan</Text>
          </TouchableOpacity>
        </View>

        {buktiUri && <Image source={{ uri: buktiUri }} style={styles.previewStruk} />}
      </View>

      <FlatList
        data={mutasi}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.itemCard}>
            <View style={styles.itemLeft}>
              <Text style={styles.itemTitle}>{item.keterangan}</Text>
              <Text style={styles.itemSub}>
                {item.kategori} • {item.tanggal} {item.jam}
              </Text>
              <Text style={styles.itemSaldo}>
                Saldo: {formatRupiah(item.saldo_akhir)}
              </Text>
            </View>
            <Text
              style={[
                styles.itemNominal,
                item.tipe === 'masuk' ? styles.masukText : styles.keluarText,
              ]}
            >
              {item.tipe === 'masuk' ? '+' : '-'}
              {formatRupiah(item.nominal)}
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  saldoCard: {
    margin: 12,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#111827',
  },
  saldoLabel: { color: '#9ca3af', fontSize: 13 },
  saldoValue: {
    color: '#ffffff',
    fontSize: 26,
    fontWeight: '700',
    marginVertical: 6,
  },
  exportBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  exportText: { color: '#fff', fontWeight: '600' },
  formCard: {
    marginHorizontal: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    gap: 8,
  },
  row: { flexDirection: 'row', gap: 8 },
  tipeBtn: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#6b7280',
    alignItems: 'center',
  },
  tipeKeluarActive: { backgroundColor: '#dc2626' },
  tipeMasukActive: { backgroundColor: '#16a34a' },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    backgroundColor: '#fff',
  },
  kategoriRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#e5e7eb',
  },
  chipActive: { backgroundColor: '#1d4ed8' },
  chipText: { fontSize: 12, color: '#111827' },
  chipTextActive: { color: '#ffffff', fontWeight: '600' },
  kameraBtn: {
    backgroundColor: '#4b5563',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simpanBtn: {
    flex: 1,
    backgroundColor: '#059669',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: '#fff', fontWeight: '600' },
  previewStruk: { width: '100%', height: 120, borderRadius: 8, marginTop: 4 },
  listContent: { padding: 12, gap: 8 },
  itemCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
  },
  itemLeft: { flex: 1, paddingRight: 8 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: '#111827' },
  itemSub: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  itemSaldo: { fontSize: 12, color: '#374151', marginTop: 4 },
  itemNominal: { fontSize: 14, fontWeight: '700' },
  masukText: { color: '#16a34a' },
  keluarText: { color: '#dc2626' },
});
