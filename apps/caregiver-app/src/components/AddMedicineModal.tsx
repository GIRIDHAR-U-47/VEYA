import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DaySlot, MedicineItem, PillShape } from '@shared/types';
import { VEYA_COLORS } from '@shared/theme';
import { PillVisual } from '@shared/components/PillVisual';

interface AddMedicineModalProps {
  visible: boolean;
  existingMedicines: MedicineItem[];
  onClose: () => void;
  onSave: (med: {
    name: string;
    dosage: string;
    time: string;
    rawTime24: string;
    category: DaySlot;
    instructions: string;
    foodTiming: 'after_food' | 'before_food' | 'anytime';
    pillShape: PillShape;
    pillColor: string;
    pillAccentColor: string;
    pillsRemaining: number;
  }) => Promise<void>;
}

const PRESETS = [
  {
    name: 'Amlodipine 5mg',
    dosage: '1 Tablet',
    instructions: 'Take after breakfast with warm water',
    pillShape: 'round' as PillShape,
    pillColor: '#FFFFFF',
    pillAccentColor: '#CBD5E1',
  },
  {
    name: 'Vitamin B12',
    dosage: '1 Capsule',
    instructions: 'Take after lunch with water',
    pillShape: 'capsule' as PillShape,
    pillColor: '#E15B78',
    pillAccentColor: '#FFFFFF',
  },
  {
    name: 'Calcium 500mg',
    dosage: '1 Tablet',
    instructions: 'Take after dinner before sleep',
    pillShape: 'oval' as PillShape,
    pillColor: '#E2E8F0',
    pillAccentColor: '#94A3B8',
  },
  {
    name: 'Paracetamol 500mg',
    dosage: '1 Tablet',
    instructions: 'Take after food only if fever or body pain',
    pillShape: 'oval' as PillShape,
    pillColor: '#FFFFFF',
    pillAccentColor: '#CBD5E1',
  },
];

const QUICK_SLOTS: { label: string; raw: string; cat: DaySlot }[] = [
  { label: '08:00 AM', raw: '08:00', cat: 'Morning' },
  { label: '01:30 PM', raw: '13:30', cat: 'Afternoon' },
  { label: '05:00 PM', raw: '17:00', cat: 'Evening' },
  { label: '09:00 PM', raw: '21:00', cat: 'Night' },
];

const PILL_STYLES: {
  id: string;
  label: string;
  shape: PillShape;
  color: string;
  accent: string;
}[] = [
  { id: 'teal-cap', label: 'Teal Capsule', shape: 'capsule', color: '#0D665C', accent: '#FFFFFF' },
  { id: 'amber-oval', label: 'Amber Softgel', shape: 'oval', color: '#FBBF24', accent: '#D97706' },
  { id: 'white-round', label: 'White Round', shape: 'round', color: '#FFFFFF', accent: '#CBD5E1' },
  { id: 'rose-cap', label: 'Rose Capsule', shape: 'capsule', color: '#E15B78', accent: '#FFFFFF' },
];

export const AddMedicineModal: React.FC<AddMedicineModalProps> = ({
  visible,
  existingMedicines,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('1 Tablet');
  const [time, setTime] = useState('01:30 PM');
  const [rawTime24, setRawTime24] = useState('13:30');
  const [category, setCategory] = useState<DaySlot>('Afternoon');
  const [foodTiming, setFoodTiming] = useState<'after_food' | 'before_food' | 'anytime'>('after_food');
  const [instructions, setInstructions] = useState('Take strictly after food with water');
  const [pillStyleId, setPillStyleId] = useState('teal-cap');
  const [stockStr, setStockStr] = useState('30');
  const [submitting, setSubmitting] = useState(false);

  const selectedStyle = PILL_STYLES.find((p) => p.id === pillStyleId) || PILL_STYLES[0];

  // Medisafe-inspired live drug safety & duplicate check
  const safetyHints = useMemo(() => {
    const clean = name.trim().toLowerCase();
    if (!clean) return [];
    const hints: string[] = [];
    const firstWord = clean.split(' ')[0];
    const dup = existingMedicines.find(
      (m) => m.name.toLowerCase().split(' ')[0] === firstWord
    );
    if (dup) {
      hints.push(`Duplicate alert: ${dup.name} is already scheduled at ${dup.time}.`);
    }
    if (clean.includes('metformin') || clean.includes('sugar')) {
      hints.push('Safety note: Diabetes medicines should be taken strictly after food.');
    }
    if (clean.includes('ibuprofen') || clean.includes('diclofenac')) {
      hints.push('Interaction check: NSAIDs may raise blood pressure; consult doctor if Amma takes BP meds.');
    }
    return hints;
  }, [name, existingMedicines]);

  const handleSubmit = async () => {
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSave({
        name: name.trim(),
        dosage: dosage.trim() || '1 Tablet',
        time: time.trim() || '01:30 PM',
        rawTime24: rawTime24.trim() || '13:30',
        category,
        instructions: instructions.trim() || 'Take with water',
        foodTiming,
        pillShape: selectedStyle.shape,
        pillColor: selectedStyle.color,
        pillAccentColor: selectedStyle.accent,
        pillsRemaining: Math.max(1, parseInt(stockStr, 10) || 30),
      });
      setName('');
      setDosage('1 Tablet');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>Add New Medicine</Text>
              <Text style={styles.sheetSub}>Syncs immediately to Amma's Parent App</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#FFFFFF" />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.formBody} showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>QUICK-FILL COMMON MEDICINES</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {PRESETS.map((p) => (
                  <Pressable
                    key={p.name}
                    onPress={() => {
                      setName(p.name);
                      setDosage(p.dosage);
                      setInstructions(p.instructions);
                    }}
                    style={styles.presetChip}
                  >
                    <Text style={styles.presetChipText}>+ {p.name}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <Text style={styles.label}>MEDICINE NAME & STRENGTH *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Shelcal 500mg"
              placeholderTextColor={VEYA_COLORS.muted}
              style={styles.input}
            />

            {safetyHints.length > 0 && (
              <View style={styles.safetyBox}>
                <Ionicons name="shield-half" size={18} color="#92400E" />
                <View style={{ flex: 1, gap: 2 }}>
                  {safetyHints.map((h) => (
                    <Text key={h} style={styles.safetyText}>
                      {h}
                    </Text>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>DOSAGE</Text>
                <TextInput value={dosage} onChangeText={setDosage} style={styles.input} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>STOCK COUNT (PILLS)</Text>
                <TextInput
                  value={stockStr}
                  onChangeText={setStockStr}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={styles.label}>TIME SLOT</Text>
            <View style={styles.slotGrid}>
              {QUICK_SLOTS.map((slot) => {
                const active = time === slot.label;
                return (
                  <Pressable
                    key={slot.label}
                    onPress={() => {
                      setTime(slot.label);
                      setRawTime24(slot.raw);
                      setCategory(slot.cat);
                    }}
                    style={[styles.slotBtn, active && styles.slotBtnActive]}
                  >
                    <Text style={[styles.slotBtnText, active && { color: '#FFFFFF' }]}>
                      {slot.label}
                    </Text>
                    <Text style={[styles.slotCatText, active && { color: VEYA_COLORS.ringOuter }]}>
                      {slot.cat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>PILL VISUAL (HELPS AMMA RECOGNIZE IT)</Text>
            <View style={styles.pillRow}>
              {PILL_STYLES.map((styleOpt) => {
                const active = pillStyleId === styleOpt.id;
                return (
                  <Pressable
                    key={styleOpt.id}
                    onPress={() => setPillStyleId(styleOpt.id)}
                    style={[styles.pillChoice, active && styles.pillChoiceActive]}
                  >
                    <PillVisual
                      shape={styleOpt.shape}
                      primaryColor={styleOpt.color}
                      accentColor={styleOpt.accent}
                      size={32}
                    />
                    <Text style={styles.pillChoiceLabel}>{styleOpt.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>FOOD TIMING & INSTRUCTIONS</Text>
            <View style={styles.foodRow}>
              {(
                [
                  { id: 'after_food', label: 'After Food' },
                  { id: 'before_food', label: 'Before Food' },
                  { id: 'anytime', label: 'Anytime' },
                ] as const
              ).map((f) => {
                const active = foodTiming === f.id;
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => setFoodTiming(f.id)}
                    style={[styles.foodChip, active && styles.foodChipActive]}
                  >
                    <Text style={[styles.foodChipText, active && { color: '#FFFFFF' }]}>
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={instructions}
              onChangeText={setInstructions}
              placeholder="Take after food with water..."
              placeholderTextColor={VEYA_COLORS.muted}
              style={[styles.input, { marginTop: 8 }]}
            />

            <View style={styles.actionsRow}>
              <Pressable onPress={onClose} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmit}
                disabled={!name.trim() || submitting}
                style={[
                  styles.saveBtn,
                  (!name.trim() || submitting) && { opacity: 0.5 },
                ]}
              >
                <Text style={styles.saveBtnText}>
                  {submitting ? 'Saving...' : 'Save & Sync'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 42, 57, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    backgroundColor: VEYA_COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  sheetHeader: {
    backgroundColor: VEYA_COLORS.teal,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  sheetSub: {
    color: VEYA_COLORS.ringOuter,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formBody: {
    padding: 18,
    paddingBottom: 30,
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: VEYA_COLORS.teal,
    marginBottom: 6,
    marginTop: 10,
  },
  presetChip: {
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  presetChipText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: VEYA_COLORS.teal,
  },
  input: {
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
    color: VEYA_COLORS.ink,
  },
  safetyBox: {
    marginTop: 8,
    backgroundColor: VEYA_COLORS.amberBg,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  safetyText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  slotGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  slotBtn: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  slotBtnActive: {
    backgroundColor: VEYA_COLORS.teal,
    borderColor: VEYA_COLORS.teal,
  },
  slotBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  slotCatText: {
    fontSize: 10,
    color: VEYA_COLORS.muted,
    marginTop: 1,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pillChoice: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 4,
  },
  pillChoiceActive: {
    borderColor: VEYA_COLORS.teal,
    backgroundColor: VEYA_COLORS.tealSoft,
    borderWidth: 1.5,
  },
  pillChoiceLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: VEYA_COLORS.ink,
    textAlign: 'center',
  },
  foodRow: {
    flexDirection: 'row',
    gap: 8,
  },
  foodChip: {
    flex: 1,
    backgroundColor: VEYA_COLORS.cream,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: 'center',
  },
  foodChipActive: {
    backgroundColor: VEYA_COLORS.teal,
    borderColor: VEYA_COLORS.teal,
  },
  foodChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: VEYA_COLORS.border,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: VEYA_COLORS.ink,
  },
  saveBtn: {
    flex: 1.5,
    backgroundColor: VEYA_COLORS.teal,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
  },
});
