import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export interface PickImageOptions {
  allowsEditing?: boolean;
  aspect?: [number, number];
  quality?: number;
  maxDataUrlLength?: number;
  source?: 'library' | 'camera';
}

export async function pickImageAsDataUrl(
  options: PickImageOptions = {}
): Promise<string | null> {
  const {
    allowsEditing = true,
    aspect,
    quality = 0.45,
    maxDataUrlLength = 900000,
    source = 'library',
  } = options;

  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Ruxsat kerak', 'Kamera orqali rasm olish uchun ruxsat bering.');
        return null;
      }
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Ruxsat kerak', 'Galereyadan rasm tanlash uchun ruxsat bering.');
        return null;
      }
    }

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing,
            aspect,
            quality,
            base64: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing,
            aspect,
            quality,
            base64: true,
          });

    if (result.canceled || !result.assets?.[0]) {
      return null;
    }

    const asset = result.assets[0];
    if (!asset.base64) {
      Alert.alert('Xatolik', 'Tanlangan rasm ma’lumotini o‘qib bo‘lmadi.');
      return null;
    }

    const mime = asset.mimeType && asset.mimeType.startsWith('image/')
      ? asset.mimeType
      : 'image/jpeg';
    const dataUrl = `data:${mime};base64,${asset.base64}`;

    if (dataUrl.length > maxDataUrlLength) {
      Alert.alert(
        'Rasm juda katta',
        'Iltimos, kichikroq hajmli rasm tanlang yoki rasmni qirqib (crop) yuklang.'
      );
      return null;
    }

    return dataUrl;
  } catch {
    Alert.alert('Xatolik', 'Rasm tanlashda muammo yuz berdi.');
    return null;
  }
}
