import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { WalletType } from '@so-chi-tieu/shared';
import { formatVnd, WALLET_TYPE_LABELS } from '@so-chi-tieu/shared';
import { useMobileFinance } from '../../src/store/FinanceContext';

export default function WalletsScreen() {
  const { wallets, walletBalances, addWallet, deleteWallet } = useMobileFinance();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('cash');
  const [bankName, setBankName] = useState('');
  const [balanceStr, setBalanceStr] = useState('0');

  const handleCreate = async () => {
    if (!name.trim()) return;
    await addWallet({
      name: name.trim(),
      type,
      bank_name: type === 'bank' || type === 'credit' ? bankName.trim() || null : null,
      account_last4: null,
      initial_balance: Number.parseFloat(balanceStr) || 0,
      color: type === 'cash' ? '#0F766E' : '#2563EB',
    });
    setName('');
    setBankName('');
    setBalanceStr('0');
    setModalOpen(false);
  };

  return (
    <View style={styles.container}>
      <Pressable style={styles.addBtn} onPress={() => setModalOpen(true)}>
        <Text style={styles.addBtnText}>+ Thêm Ví (Tiền mặt, Ngân hàng...)</Text>
      </Pressable>

      <FlatList
        data={wallets}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: 10 }}
        ListEmptyComponent={
          <Text style={styles.empty}>Chưa có ví nào. Hãy bấm nút trên để thêm ví.</Text>
        }
        renderItem={({ item }) => (
          <Pressable
            onLongPress={() =>
              Alert.alert('Xóa ví?', item.name, [
                { text: 'Hủy', style: 'cancel' },
                { text: 'Xóa', style: 'destructive', onPress: () => void deleteWallet(item.id) },
              ])
            }
            style={[styles.card, { borderLeftColor: item.color }]}
          >
            <View>
              <Text style={styles.typeLabel}>{WALLET_TYPE_LABELS[item.type]}</Text>
              <Text style={styles.name}>{item.name}</Text>
              {item.bank_name ? <Text style={styles.bank}>{item.bank_name}</Text> : null}
            </View>
            <Text style={styles.balance}>
              {formatVnd(walletBalances.get(item.id) ?? 0)}
            </Text>
          </Pressable>
        )}
      />

      <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Cài đặt Ví mới</Text>

            <View style={styles.chipRow}>
              {(Object.keys(WALLET_TYPE_LABELS) as WalletType[]).map((k) => (
                <Pressable
                  key={k}
                  onPress={() => setType(k)}
                  style={[styles.chip, type === k && styles.chipActive]}
                >
                  <Text style={[styles.chipText, type === k && styles.chipTextActive]}>
                    {WALLET_TYPE_LABELS[k]}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Tên ví</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="VD: Tiền mặt, Vietcombank..."
            />

            {(type === 'bank' || type === 'credit') && (
              <>
                <Text style={styles.label}>Tên ngân hàng</Text>
                <TextInput
                  style={styles.input}
                  value={bankName}
                  onChangeText={setBankName}
                  placeholder="VD: Vietcombank, BIDV..."
                />
              </>
            )}

            <Text style={styles.label}>Số dư ban đầu (VNĐ)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={balanceStr}
              onChangeText={setBalanceStr}
            />

            <View style={styles.btnRow}>
              <Pressable onPress={() => setModalOpen(false)} style={styles.cancelBtn}>
                <Text style={{ color: '#475569', fontWeight: '600' }}>Hủy</Text>
              </Pressable>
              <Pressable onPress={handleCreate} style={styles.saveBtn}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Lưu ví</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 14 },
  addBtn: {
    backgroundColor: '#0F766E',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  empty: { textAlign: 'center', color: '#64748B', marginTop: 32 },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
  },
  typeLabel: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  name: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  bank: { fontSize: 12, color: '#64748B' },
  balance: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 18 },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#F1F5F9' },
  chipActive: { backgroundColor: '#0F766E' },
  chipText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
  label: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 8, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#0F766E',
    alignItems: 'center',
  },
});
