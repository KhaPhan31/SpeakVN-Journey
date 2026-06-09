import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image as RNImage,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import Button from '@/components/ui/Button';

// Category Definitions
const CATEGORIES = [
  { value: 'BUG', label: 'Báo lỗi', icon: 'bug-outline', color: '#EF4444', bg: '#FEE2E2' },
  { value: 'SUGGESTION', label: 'Góp ý', icon: 'bulb-outline', color: '#F59E0B', bg: '#FEF3C7' },
  { value: 'CONTENT', label: 'Nội dung', icon: 'book-outline', color: '#10B981', bg: '#D1FAE5' },
  { value: 'OTHER', label: 'Khác', icon: 'help-circle-outline', color: '#3B82F6', bg: '#DBEAFE' },
];

const STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  PENDING: { label: 'Chờ xử lý', color: '#F59E0B', bg: '#FEF3C7' },
  PROCESSING: { label: 'Đang xử lý', color: '#3B82F6', bg: '#DBEAFE' },
  RESOLVED: { label: 'Đã giải quyết', color: '#10B981', bg: '#D1FAE5' },
  REJECTED: { label: 'Từ chối', color: '#EF4444', bg: '#FEE2E2' },
};

export default function FeedbackScreen() {
  const router = useRouter();
  
  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<'send' | 'history'>('send');

  // Submit Form States
  const [category, setCategory] = useState('BUG');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // History States
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedFeedbacks, setExpandedFeedbacks] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedFeedbacks(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await apiService.getMyUserFeedbacks();
      if (res.success && res.data) {
        // Sort history by date descending
        const sorted = Array.isArray(res.data) 
          ? [...res.data].sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime()) 
          : [];
        setFeedbacks(sorted);
      }
    } catch (error) {
      console.error('Lỗi khi tải lịch sử phản hồi:', error);
    } finally {
      setLoadingHistory(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab]);

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tiêu đề phản hồi.');
      return;
    }
    if (!content.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập nội dung chi tiết.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category,
        title: title.trim(),
        content: content.trim(),
        screenshotUrl: screenshotUrl.trim() || undefined,
      };

      const res = await apiService.submitUserFeedback(payload);
      if (res.success) {
        Alert.alert('Thành công', 'Cảm ơn ý kiến đóng góp của bạn! Hệ thống đã ghi nhận phản hồi.');
        // Reset form
        setTitle('');
        setContent('');
        setScreenshotUrl('');
        setCategory('BUG');
        // Switch to history tab to view the submitted feedback
        setActiveTab('history');
      } else {
        Alert.alert('Thất bại', res.error || 'Đã xảy ra lỗi khi gửi phản hồi. Vui lòng thử lại.');
      }
    } catch (error) {
      Alert.alert('Lỗi kết nối', 'Không thể kết nối tới máy chủ.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    try {
      const d = new Date(dateString);
      return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch {
      return dateString;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <DoodleIcon name="arrow-back" size={24} color={COLORS.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Ý KIẾN PHẢN HỒI</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <Pressable
          style={[styles.tab, activeTab === 'send' && styles.activeTab]}
          onPress={() => setActiveTab('send')}
        >
          <DoodleIcon 
            name="create-outline" 
            size={18} 
            color={activeTab === 'send' ? COLORS.primary : COLORS.textSecondary} 
          />
          <Text style={[styles.tabText, activeTab === 'send' && styles.activeTabText]}>
            Gửi phản hồi
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tab, activeTab === 'history' && styles.activeTab]}
          onPress={() => setActiveTab('history')}
        >
          <DoodleIcon 
            name="time-outline" 
            size={18} 
            color={activeTab === 'history' ? COLORS.primary : COLORS.textSecondary} 
          />
          <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
            Lịch sử gửi
          </Text>
        </Pressable>
      </View>

      {/* Content */}
      {activeTab === 'send' ? (
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>CHỌN DANH MỤC</Text>
            <View style={styles.categoriesGrid}>
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat.value;
                return (
                  <Pressable
                    key={cat.value}
                    style={[
                      styles.categoryOption,
                      isSelected && { borderColor: cat.color, backgroundColor: cat.bg },
                    ]}
                    onPress={() => setCategory(cat.value)}
                  >
                    <DoodleIcon 
                      name={cat.icon as any} 
                      size={20} 
                      color={isSelected ? cat.color : COLORS.textSecondary} 
                    />
                    <Text style={[styles.categoryLabel, isSelected && { color: cat.color, fontWeight: '700' }]}>
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>TIÊU ĐỀ PHẢN HỒI</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                style={styles.textInput}
                placeholder="Nhập tóm tắt vấn đề..."
                maxLength={100}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>NỘI DUNG CHI TIẾT</Text>
              <TextInput
                value={content}
                onChangeText={setContent}
                style={[styles.textInput, styles.multilineInput]}
                placeholder="Mô tả chi tiết lỗi hoặc ý kiến đóng góp của bạn..."
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>ĐƯỜNG DẪN ẢNH CHỤP MÀN HÌNH (TÙY CHỌN)</Text>
              <TextInput
                value={screenshotUrl}
                onChangeText={setScreenshotUrl}
                style={styles.textInput}
                placeholder="Link ảnh minh họa lỗi (nếu có)..."
                autoCapitalize="none"
                keyboardType="url"
              />
            </View>

            <Button
              title={submitting ? 'ĐANG GỬI...' : 'GỬI PHẢN HỒI'}
              onPress={handleSubmit}
              variant="doodle"
              disabled={submitting}
              loading={submitting}
              style={styles.submitBtn}
            />
          </View>
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          {loadingHistory && feedbacks.length === 0 ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Đang tải lịch sử phản hồi...</Text>
            </View>
          ) : feedbacks.length === 0 ? (
            <ScrollView
              contentContainerStyle={styles.emptyContainer}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchHistory(); }} colors={[COLORS.primary]} tintColor={COLORS.primary} />
              }
            >
              <View style={styles.emptyIconCircle}>
                <DoodleIcon name="chatbubble-ellipses-outline" size={48} color={COLORS.textSecondary} />
              </View>
              <Text style={styles.emptyTitle}>Chưa có ý kiến nào</Text>
              <Text style={styles.emptySubtitle}>
                Các đóng góp của bạn sẽ hiển thị tại đây để theo dõi tiến độ giải quyết.
              </Text>
              <Button
                title="GỬI Ý KIẾN NGAY"
                onPress={() => setActiveTab('send')}
                variant="outline"
                size="small"
                style={{ marginTop: 10 }}
              />
            </ScrollView>
          ) : (
            <ScrollView
              contentContainerStyle={styles.historyList}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchHistory(); }} colors={[COLORS.primary]} tintColor={COLORS.primary} />
              }
            >
              {feedbacks.map((item) => {
                const catInfo = CATEGORIES.find(c => c.value === item.category) || CATEGORIES[3];
                const statusInfo = STATUS_MAP[item.status] || { label: item.status, color: '#6B7280', bg: '#F3F4F6' };
                const isExpanded = !!expandedFeedbacks[item.id];

                return (
                  <View key={item.id} style={styles.historyCard}>
                    {/* Header Row */}
                    <View style={styles.cardHeader}>
                      <View style={[styles.catTag, { backgroundColor: catInfo.bg, borderColor: catInfo.color }]}>
                        <DoodleIcon name={catInfo.icon as any} size={12} color={catInfo.color} />
                        <Text style={[styles.catTagText, { color: catInfo.color }]}>{catInfo.label}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                        <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
                      </View>
                    </View>

                    {/* Content */}
                    <Text style={styles.feedbackTitle}>Tiêu đề: {item.title}</Text>

                    {isExpanded ? (
                      <>
                        <Text style={styles.feedbackContent}>
                          {item.category === 'BUG' ? 'Mô tả chi tiết lỗi' : 'Mô tả chi tiết'}: {item.content}
                        </Text>

                        {item.screenshotUrl ? (
                          <View style={styles.screenshotContainer}>
                            <Text style={styles.screenshotLabel}>Ảnh đính kèm:</Text>
                            <RNImage 
                              source={{ uri: item.screenshotUrl }} 
                              style={styles.screenshotImage} 
                              resizeMode="contain"
                            />
                          </View>
                        ) : null}

                        <Text style={styles.feedbackDate}>Gửi lúc: {formatDate(item.createdAt)}</Text>

                        {/* Admin Response Note */}
                        {item.adminNote ? (
                          <View style={styles.adminNoteBox}>
                            <View style={styles.adminHeader}>
                              <DoodleIcon name="ribbon-outline" size={14} color={COLORS.primary} />
                              <Text style={styles.adminTitle}>Phản hồi từ Ban Quản Trị:</Text>
                            </View>
                            <Text style={styles.adminContent}>{item.adminNote}</Text>
                          </View>
                        ) : null}
                      </>
                    ) : null}

                    {/* Toggle Button */}
                    <Pressable 
                      style={styles.detailsBtn} 
                      onPress={() => toggleExpand(item.id)}
                    >
                      <Text style={styles.detailsBtnText}>
                        {isExpanded ? 'Thu gọn' : 'Xem chi tiết'}
                      </Text>
                      <DoodleIcon 
                        name={isExpanded ? 'chevron-up' : 'chevron-down'} 
                        size={14} 
                        color={COLORS.primary} 
                      />
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAFAF9',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontFamily: 'Nunito-Black',
    fontSize: 18,
    color: COLORS.text,
    letterSpacing: 0.5,
  },
  placeholder: {
    width: 32,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 2,
    borderColor: COLORS.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  activeTab: {
    borderBottomWidth: 3,
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  activeTabText: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: COLORS.border,
    padding: 16,
    shadowColor: COLORS.border,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 0,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  categoryOption: {
    flex: 1,
    minWidth: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E7E5E4',
    gap: 8,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  textInput: {
    backgroundColor: '#FAF8F5',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.text,
  },
  multilineInput: {
    height: 120,
  },
  submitBtn: {
    marginTop: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    marginTop: 60,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F5F5F4',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: 'Nunito-Bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  historyList: {
    padding: 16,
    gap: 12,
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  catTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  catTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  feedbackTitle: {
    fontSize: 15,
    fontFamily: 'Nunito-Bold',
    color: COLORS.text,
    marginBottom: 6,
  },
  feedbackContent: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  screenshotContainer: {
    marginTop: 8,
    marginBottom: 8,
  },
  screenshotLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  screenshotImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: '#F5F5F4',
  },
  feedbackDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  adminNoteBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1.5,
    borderTopColor: '#F5F5F4',
    backgroundColor: '#F8FAF5',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1.5,
    borderColor: '#E6F4EA',
  },
  adminHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  adminTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  adminContent: {
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 18,
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF8F5',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 6,
    marginTop: 10,
    shadowColor: COLORS.border,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 0,
    elevation: 1,
  },
  detailsBtnText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '800',
  },
});
