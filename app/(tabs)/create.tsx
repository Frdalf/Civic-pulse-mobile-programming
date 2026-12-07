import { Alert, Image, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ErrorText } from '@/components/ui/ErrorText';
import { FormScreen } from '@/components/ui/FormScreen';
import { TextField } from '@/components/ui/TextField';
import { CATEGORY_META, REPORT_CATEGORIES } from '@/constants/categories';
import { colors } from '@/constants/colors';
import { useCreateReport } from '@/hooks/useCreateReport';

export default function CreateReportScreen() {
  const f = useCreateReport();

  const onSubmit = async () => {
    const result = await f.submit();
    if (result === 'terkirim') {
      Alert.alert('Terkirim', 'Laporan Anda berhasil dikirim. Terima kasih!');
    } else if (result === 'antre') {
      Alert.alert('Disimpan offline', 'Laporan akan dikirim otomatis saat koneksi kembali.');
    }
  };

  return (
    <FormScreen>
      <Text style={styles.title} accessibilityRole="header">
        Buat Laporan
      </Text>

      <Text style={styles.label}>Kategori</Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {REPORT_CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={CATEGORY_META[c].label}
            color={CATEGORY_META[c].color}
            value={c}
            selected={f.category === c}
            onPress={f.selectCategory}
            role="radio"
          />
        ))}
      </View>

      <TextField
        label="Deskripsi"
        value={f.description}
        onChangeText={f.setDescription}
        multiline
        maxLength={500}
        placeholder="Jelaskan masalah dan patokan lokasinya"
        accessibilityHint="Minimal 10 karakter"
      />

      <Text style={styles.label}>Lokasi</Text>
      <Text style={styles.location} accessibilityLiveRegion="polite">
        {f.location
          ? `${f.location.latitude.toFixed(5)}, ${f.location.longitude.toFixed(5)}`
          : (f.locationError ?? 'Mencari lokasi…')}
      </Text>
      {f.locationPermission === 'denied' ? (
        <View style={styles.permission}>
          <Button
            label="Buka Pengaturan Lokasi"
            variant="secondary"
            onPress={() => void f.openLocationSettings()}
            accessibilityHint="Lokasi wajib untuk menandai titik laporan"
          />
        </View>
      ) : null}

      <Text style={styles.label}>Foto</Text>
      {f.photoUri ? (
        <Image
          source={{ uri: f.photoUri }}
          style={styles.photo}
          accessibilityLabel="Pratinjau foto laporan"
        />
      ) : null}
      <Button
        label={f.photoUri ? 'Ambil Ulang Foto' : 'Ambil Foto'}
        variant="secondary"
        onPress={f.takePhoto}
        loading={f.isCapturing}
        disabled={!f.location}
        accessibilityHint="Membuka kamera; koordinat dan waktu dicetak di foto"
      />

      {f.cameraDenied ? (
        <View style={styles.permission}>
          <Button
            label="Buka Pengaturan Kamera"
            variant="secondary"
            onPress={() => void f.openCameraSettings()}
          />
        </View>
      ) : null}

      <View style={styles.spacer} />
      <ErrorText message={f.error} />
      <Button
        label="Kirim Laporan"
        onPress={onSubmit}
        loading={f.isSubmitting}
        accessibilityHint="Mengirim laporan; disimpan offline bila tidak ada koneksi"
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  permission: { marginTop: 8, marginBottom: 8 },
  title: { marginBottom: 16, fontSize: 24, fontWeight: '700', color: colors.text },
  label: { marginBottom: 6, fontWeight: '600', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  location: { marginBottom: 16, color: colors.textMuted },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 12, marginBottom: 8 },
  spacer: { height: 24 },
});
