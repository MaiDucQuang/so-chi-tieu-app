import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import type { TransactionType } from '@so-chi-tieu/shared';
import { formatVnd, reverseGeocodeNominatim } from '@so-chi-tieu/shared';
import { useMobileFinance } from '../../src/store/FinanceContext';

export default function HomeScreen() {
  const {
    isLoading,
    wallets,
    categories,
    totalBalance,
    periodMode,
    setPeriodMode,
    periodOffset,
    setPeriodOffset,
    periodRange,
    periodTransactions,
    periodSummary,
    addTransaction,
    deleteTransaction,
  } = useMobileFinance();

  const [modalOpen, setModalOpen] = useState(false);
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [locating, setLocating] = useState(false);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0F766E" />
      </View>
    );
  }

  const walletMap = new Map(wallets.map((w) => [w.id, w]));
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const openAddModal = () => {
    if (wallets.length === 0) {
      Alert.alert('Chưa có ví', 'Vui lòng qua tab Ví Tiền để tạo ví đầu tiên.');
      return;
    }
    setTxType('expense');
    setAmountStr('');
    setWalletId(wallets[0].id);
    const firstExp = categories.find((c) => c.type === 'expense');
    setCategoryId(firstExp?.id ?? '');
    setNote('');
    setAddress('');
    setCoords(null);
    setModalOpen(true);
  };

  const handleAutoLocate = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Quyền vị trí', 'Bạn cần cấp quyền vị trí để tự động định vị.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;
      setCoords({ lat: latitude, lon: longitude });
      const resolved = await reverseGeocodeNominatim(latitude, longitude);
      setAddress(resolved);
    } catch {
      Alert.alert('Lỗi', 'Không lấy được vị trí GPS hiện tại.');
    } finally {
      setLocating(false);
    }
  };

  const handleSave = async () => {
    const amount = Number.parseFloat(amountStr);
    if (Number.isNaN(amount) || amount <= 0 || !walletId) return;
    await addTransaction({
      type: txType,
      amount,
      wallet_id: walletId,
      to_wallet_id: null,
      category_id: categoryId || null,
      note: note.trim() || null,
      occurred_at: new Date().toISOString(),
      location_address: address.trim() || null,
      latitude: coords?.lat ?? null,
      longitude: coords?.lon ?? null,
    });
    setModalOpen(false);
  };

  const filteredCats = categories.filter((c) => c.type === (txType === 'income' ? 'income' : 'expense'));

  return (
    <View style={styles.container}>
      <View style={styles.balanceBanner}>
        <Text style={styles.balanceLabel}>Tổng số dư ({wallets.length} ví)</Text>
        <Text style={styles.balanceValue}>{formatVnd(totalBalance)}</Text>
      </View>

      {/* Bộ lọc Tuần / Tháng */}
      <View style={styles.periodBar}>
        <View style={styles.modeSwitch}>
          <Pressable
            onPress={() => {
              setPeriodMode('week');
              setPeriodOffset(0);
            }}
            style={[styles.modeBtn, periodMode === 'week' && styles.modeBtnActive]}
          >
            <Text style={[styles.modeText, periodMode === 'week' && styles.modeTextActive]}>
              Tuần
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setPeriodMode('month');
              setPeriodOffset(0);
            }}
            style={[styles.modeBtn, periodMode === 'month' && styles.modeBtnActive]}
          >
            <Text style={[styles.modeText, periodMode === 'month' && styles.modeTextActive]}>
              Tháng
            </Text>
          </Pressable>
        </View>

        <View style={styles.navRow}>
          <Pressable onPress={() => setPeriodOffset(periodOffset - 1)} style={styles.navBtn}>
            <Text style={styles.navBtnText}>‹</Text>
          </Pressable>
          <Text style={styles.periodLabel}>{periodRange.label}</Text>
          <Pressable onPress={() => setPeriodOffset(periodOffset + 1)} style={styles.navBtn}>
            <Text style={styles.navBtnText}>›</Text>
          </Pressable>
        </View>
      </View>

      {/* Thu / Chi */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.sumLabel}>Thu nhập</Text>
          <Text style={[styles.sumVal, { color: '#059669' }]}>
            +{formatVnd(periodSummary.totalIncome)}
          </Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.sumLabel}>Chi tiêu</Text>
          <Text style={[styles.sumVal, { color: '#E11D48' }]}>
            -{formatVnd(periodSummary.totalExpense)}
          </Text>
        </View>
      </View>

      <FlatList
        data={periodTransactions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 90, gap: 8 }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Chưa có giao dịch nào trong kỳ này.</Text>
        }
        renderItem={({ item }) => {
          const cat = item.category_id ? catMap.get(item.category_id) : null;
          const wallet = walletMap.get(item.wallet_id);
          return (
            <Pressable
              onLongPress={() =>
                Alert.alert('Xóa giao dịch?', item.note || cat?.name || '', [
                  { text: 'Hủy', style: 'cancel' },
                  {
                    text: 'Xóa',
                    style: 'destructive',
                    onPress: () => void deleteTransaction(item.id),
                  },
                ])
              }
              style={styles.txCard}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.txTitle}>{cat?.name ?? 'Giao dịch'}</Text>
                {item.note ? <Text style={styles.txNote}>{item.note}</Text> : null}
                <Text style={styles.txMeta}>
                  {wallet?.name ?? 'Ví'}
                  {item.location_address ? ` · 📍 ${item.location_address}` : ''}
                </Text>
              </View>
              <Text
                style={[
                  styles.txAmount,
                  { color: item.type === 'income' ? '#059669' : '#E11D48' },
                ]}
              >
                {item.type === 'income' ? '+' : '-'}
                {formatVnd(item.amount)}
              </Text>
            </Pressable>
          );
        }}
      />

      <Pressable style={styles.fab} onPress={openAddModal}>
        <Text style={styles.fabText}>+ Ghi chép</Text>
      </Pressable>

      <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Ghi chép Thu / Chi</Text>
              <Pressable onPress={() => setModalOpen(false)}>
                <Text style={{ color: '#64748B', fontWeight: '600' }}>Đóng</Text>
              </Pressable>
            </View>

            <View style={styles.typeRow}>
              <Pressable
                onPress={() => setTxType('expense')}
                style={[styles.typeBtn, txType === 'expense' && { backgroundColor: '#E11D48' }]}
              >
                <Text style={[styles.typeText, txType === 'expense' && { color: '#FFF' }]}>
                  Chi tiêu
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTxType('income')}
                style={[styles.typeBtn, txType === 'income' && { backgroundColor: '#059669' }]}
              >
                <Text style={[styles.typeText, txType === 'income' && { color: '#FFF' }]}>
                  Thu nhập
                </Text>
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 360 }}>
              <Text style={styles.label}>Số tiền (VNĐ)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={amountStr}
                onChangeText={setAmountStr}
                placeholder="VD: 150000"
              />

              <Text style={styles.label}>Chọn Ví</Text>
              <View style={styles.chipRow}>
                {wallets.map((w) => (
                  <Pressable
                    key={w.id}
                    onPress={() => setWalletId(w.id)}
                    style={[styles.chip, walletId === w.id && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, walletId === w.id && styles.chipTextActive]}>
                      {w.name}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>Danh mục</Text>
              <View style={styles.chipRow}>
                {filteredCats.map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() => setCategoryId(c.id)}
                    style={[styles.chip, categoryId === c.id && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, categoryId === c.id && styles.chipTextActive]}>
                      {c.name}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.gpsRow}>
                <Text style={styles.label}>Địa điểm</Text>
                <Pressable onPress={handleAutoLocate} disabled={locating} style={styles.gpsBtn}>
                  <Text style={styles.gpsBtnText}>
                    {locating ? 'Đang định vị...' : '📍 Tự định vị GPS'}
                  </Text>
                </Pressable>
              </View>
              <TextInput
                style={styles.input}
                value={address}
                onChangeText={setAddress}
                placeholder="Nhập địa chỉ hoặc bấm Tự định vị"
              />

              <Text style={styles.label}>Ghi chú</Text>
              <TextInput
                style={styles.input}
                value={note}
                onChangeText={setNote}
                placeholder="Ghi chú thêm..."
              />
            </ScrollView>

            <Pressable style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>Lưu giao dịch</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  balanceBanner: {
    backgroundColor: '#0F766E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  balanceLabel: { color: '#CCFBF1', fontSize: 12, fontWeight: '600' },
  balanceValue: { color: '#FFFFFF', fontSize: 26, fontWeight: '800', marginTop: 4 },
  periodBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modeSwitch: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 8, padding: 2 },
  modeBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 6 },
  modeBtnActive: { backgroundColor: '#FFFFFF' },
  modeText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  modeTextActive: { color: '#0F766E' },
  navRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navBtn: { paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#F1F5F9', borderRadius: 6 },
  navBtnText: { fontSize: 16, fontWeight: '700', color: '#334155' },
  periodLabel: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sumLabel: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  sumVal: { fontSize: 16, fontWeight: '800', marginTop: 4 },
  emptyText: { textAlign: 'center', color: '#64748B', marginTop: 32 },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  txTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  txNote: { fontSize: 12, color: '#475569', marginTop: 2 },
  txMeta: { fontSize: 11, color: '#64748B', marginTop: 3 },
  txAmount: { fontSize: 14, fontWeight: '800', marginLeft: 8 },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    backgroundColor: '#0F766E',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 28,
    elevation: 4,
  },
  fabText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  typeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  typeText: { fontWeight: '700', color: '#475569', fontSize: 13 },
  label: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 10, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#F1F5F9' },
  chipActive: { backgroundColor: '#0F766E' },
  chipText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
  gpsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  gpsBtn: { backgroundColor: '#CCFBF1', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  gpsBtnText: { fontSize: 11, fontWeight: '700', color: '#0F766E' },
  saveBtn: {
    marginTop: 14,
    backgroundColor: '#0F766E',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
