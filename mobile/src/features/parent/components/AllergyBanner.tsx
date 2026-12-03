import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { AlertCircle, CheckCircle2, Edit3 } from 'lucide-react-native';
import { radius, spacing, typography } from '../../../shared/theme/tokens';
import { useThemeColors } from '../../../shared/theme/useThemeStore';

interface AllergyBannerProps {
  allergies: string[];
  dislikedFoods?: string[];
  foodNote?: string;
  onEdit?: () => void;
}

export const AllergyBanner: React.FC<AllergyBannerProps> = ({
  allergies,
  dislikedFoods = [],
  foodNote,
  onEdit,
}) => {
  const c = useThemeColors();
  const hasRestrictions = allergies.length > 0 || dislikedFoods.length > 0;

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: allergies.length > 0
            ? c.dangerBg
            : dislikedFoods.length > 0
              ? c.warningBg
              : c.successBg,
          borderColor: allergies.length > 0
            ? c.danger
            : dislikedFoods.length > 0
              ? c.warning
              : c.success,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          {hasRestrictions ? (
            <AlertCircle size={18} color={allergies.length > 0 ? c.danger : c.warning} />
          ) : (
            <CheckCircle2 size={18} color={c.success} />
          )}
          <Text
            style={[
              styles.title,
              {
                color: allergies.length > 0
                  ? c.dangerText
                  : dislikedFoods.length > 0
                    ? c.warningText
                    : c.successText,
              },
            ]}
          >
            {hasRestrictions ? 'Ovqatlanish cheklovlari' : 'Allergiya va cheklov yo‘q'}
          </Text>
        </View>
        {onEdit && (
          <TouchableOpacity onPress={onEdit} style={styles.editBtn}>
            <Edit3 size={14} color={c.primaryDark} />
            <Text style={[styles.editText, { color: c.primaryDark }]}>Tahrirlash</Text>
          </TouchableOpacity>
        )}
      </View>

      {allergies.length > 0 && (
        <Text style={[styles.line, { color: c.dangerText }]}>
          Allergiya: {allergies.join(', ')}
        </Text>
      )}
      {dislikedFoods.length > 0 && (
        <Text style={[styles.line, { color: c.warningText }]}>
          Yoqtirmaydigan ovqatlar: {dislikedFoods.join(', ')}
        </Text>
      )}
      {foodNote ? (
        <Text style={[styles.note, { color: c.textSecondary }]}>Eslatma: {foodNote}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  title: { fontSize: typography.sm, fontWeight: '700' },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4 },
  editText: { fontSize: 12, fontWeight: '700' },
  line: { fontSize: typography.xs, fontWeight: '600', marginTop: 6 },
  note: { fontSize: 11, marginTop: 4 },
});
