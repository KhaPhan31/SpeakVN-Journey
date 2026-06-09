import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet, View, Text, ScrollView, Pressable,
  TextInput, Alert, ActivityIndicator, RefreshControl, Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import { useGameStore } from '@/store/useGameStore';
import { DoodleLoading } from '@/components/ui/DoodleLoading';
import { Avatar } from '@/components/ui/Avatar';
import ChatModal from '@/components/ui/ChatModal';
import * as StompJs from "@stomp/stompjs";
import { API_ENDPOINTS } from '@/utils/constants';
import { storageService } from '@/services/storage';
import { formatLastActive } from '@/utils/date';

type Tab = 'friends' | 'requests' | 'sent' | 'search';

const FriendProfileModal = ({ visible, friend, onClose }: { visible: boolean; friend: any; onClose: () => void }) => {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !friend) return;
    setProfile(null);
    setLoading(true);
    apiService.getFriendProfile(friend.userId)
      .then(res => { if (res.success) setProfile(res.data); })
      .finally(() => setLoading(false));
  }, [visible, friend?.userId]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={pStyles.overlay}>
        <View style={pStyles.modal}>
          {loading || !profile ? (
            <View style={{ padding: 40 }}><DoodleLoading message="Đang tải..." /></View>
          ) : (
            <>
              <View style={pStyles.header}>
                <Avatar name={profile.fullName} uri={profile.avatar_url || profile.avatarUrl} size={72} />
                <Text style={pStyles.name}>{profile.fullName || 'Người dùng'}</Text>
                <View style={pStyles.chipRow}>
                  {profile.region && (
                    <View style={pStyles.chip}><DoodleIcon name="location-outline" size={11} color={COLORS.primary} /><Text style={pStyles.chipText}>{profile.region}</Text></View>
                  )}
                </View>
              </View>
              <View style={pStyles.statsRow}>
                <View style={pStyles.stat}>
                  <DoodleIcon name="star" size={22} color="#F59E0B" />
                  <Text style={pStyles.statVal}>{profile.totalStars ?? 0}</Text>
                  <Text style={pStyles.statLabel}>SAO</Text>
                </View>
                <View style={pStyles.stat}>
                  <DoodleIcon name="flame" size={22} color="#F97316" />
                  <Text style={pStyles.statVal}>{profile.currentStreakDays ?? 0}</Text>
                  <Text style={pStyles.statLabel}>CHUỖI</Text>
                </View>
              </View>
              <Pressable onPress={onClose} style={pStyles.closeBtn}>
                <Text style={pStyles.closeBtnText}>Đóng</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const pStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modal: { width: '100%', maxWidth: 360, backgroundColor: '#FBF6EF', borderRadius: 28, borderWidth: 3, borderColor: COLORS.border, shadowColor: COLORS.border, shadowOffset: { width: 8, height: 8 }, shadowOpacity: 1, shadowRadius: 0, overflow: 'hidden' },
  header: { backgroundColor: COLORS.primary, padding: 24, alignItems: 'center', gap: 8 },
  name: { fontSize: 20, fontWeight: '900', color: 'white', textAlign: 'center' },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, gap: 4 },
  chipText: { fontSize: 11, fontWeight: '900', color: 'white' },
  statsRow: { flexDirection: 'row', padding: 20, gap: 12 },
  stat: { flex: 1, backgroundColor: 'white', borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, padding: 14, alignItems: 'center', gap: 2, shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
  statVal: { fontSize: 22, fontWeight: '900', color: COLORS.text },
  statLabel: { fontSize: 9, fontWeight: '900', color: COLORS.textSecondary },
  closeBtn: { margin: 16, marginTop: 0, height: 48, backgroundColor: 'white', borderRadius: 14, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
  closeBtnText: { fontSize: 14, fontWeight: '900', color: COLORS.text },
});

export default function FriendsScreen() {
  const router = useRouter();
  const { user } = useGameStore();
  const [activeTab, setActiveTab] = useState<Tab>('friends');
  const [loading, setLoading] = useState(false);
  const [friends, setFriends] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [sent, setSent] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [profileModal, setProfileModal] = useState<{ visible: boolean; friend: any }>({ visible: false, friend: null });
  const [chatModalVisible, setChatModalVisible] = useState(false);
  const [activeChatFriend, setActiveChatFriend] = useState<any>(null);
  const activeChatFriendRef = React.useRef<any>(null);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    storageService.getAccessToken().then(setToken);
  }, []);

  const brokerUrl = React.useMemo(() => {
    let baseUrl = API_ENDPOINTS.BASE_URL;
    if (!baseUrl) {
      return "wss://speakvn-backend-670338943429.asia-southeast1.run.app/ws/websocket";
    }
    const wsUrl = baseUrl.replace(/^http/, 'ws');
    return wsUrl.replace('/api/v1', '/ws/websocket');
  }, []);

  useEffect(() => {
    activeChatFriendRef.current = activeChatFriend;
  }, [activeChatFriend]);

  const unwrap = (res: any) => {
    const d = res?.data;
    if (Array.isArray(d)) return d;
    if (Array.isArray(d?.data)) return d.data;
    return [];
  };

  const fetchFriends = useCallback(async () => {
    setLoading(true);
    try { setFriends(unwrap(await apiService.getFriends())); }
    catch { } finally { setLoading(false); }
  }, []);

  const fetchPending = useCallback(async () => {
    try { setPending(unwrap(await apiService.getPendingFriendRequests())); } catch { }
  }, []);

  const fetchSent = useCallback(async () => {
    try { setSent(unwrap(await apiService.getSentFriendRequests())); } catch { }
  }, []);

  useEffect(() => { fetchFriends(); fetchPending(); }, []);
  useEffect(() => { if (activeTab === 'sent') fetchSent(); }, [activeTab]);

  useEffect(() => {
    let cancelled = false;
    const loadUnread = async () => {
      try {
        const res = await apiService.getUnreadCounts();
        if (res.success && res.data && !cancelled) {
          setUnreadCounts(res.data);
        }
      } catch {}
    };
    loadUnread();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!token || !user?.id) return;

    const client = new StompJs.Client({
      brokerURL: brokerUrl,
      webSocketFactory: () => new WebSocket(brokerUrl),
      appendMissingNULLonIncoming: true,
      connectHeaders: { Authorization: `Bearer ${token}` },
      connectionTimeout: 10000,
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        client.subscribe(`/topic/chat/${user.id}`, (frame: any) => {
          try {
            const newMessage = JSON.parse(frame.body);
            if (String(newMessage.type ?? '') === 'READ_RECEIPT') return;

            if (String(newMessage.type ?? '') === 'USER_STATUS') {
              const friendId = String(newMessage.senderId ?? '');
              const isOnline = newMessage.content === 'ONLINE';
              const lastActive = newMessage.timestamp || new Date().toISOString();
              
              setFriends((prev) =>
                prev.map((f) =>
                  String(f.userId) === friendId
                    ? { ...f, isOnline, lastActiveAt: lastActive }
                    : f
                )
              );

              const open = activeChatFriendRef.current;
              if (open && String(open.userId || open.id) === friendId) {
                setActiveChatFriend((prev: any) => prev ? { ...prev, isOnline, lastActiveAt: lastActive } : null);
              }
              return;
            }

            const senderId = String(newMessage.senderId ?? '');
            if (!senderId) return;
            if (String(newMessage.recipientId ?? '') !== String(user.id)) return;
            if (!String(newMessage.content ?? '').trim()) return;

            const open = activeChatFriendRef.current;
            if (open && String(open.userId || open.id) === senderId) return;

            setUnreadCounts((prev) => ({
              ...prev,
              [senderId]: (prev[senderId] || 0) + 1,
            }));
          } catch {}
        });
      },
    });

    client.activate();
    return () => {
      try { client.deactivate(); } catch {}
    };
  }, [token, user?.id, brokerUrl]);

  const handleOpenChat = (friend: any) => {
    setUnreadCounts(prev => ({ ...prev, [friend.userId]: 0 }));
    setActiveChatFriend(friend);
    setChatModalVisible(true);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      Alert.alert('Lưu ý', 'Nhập ít nhất 2 ký tự để tìm kiếm.'); return;
    }
    setLoading(true); setHasSearched(false);
    try {
      const res = await apiService.searchFriends(searchQuery.trim());
      if (res.success) { setSearchResults(Array.isArray(res.data) ? res.data : []); setHasSearched(true); }
    } catch { } finally { setLoading(false); }
  };

  const handleSendRequest = async (userId: string) => {
    const res = await apiService.sendFriendRequest(userId);
    if (res.success) {
      Alert.alert('Thành công', 'Đã gửi lời mời kết bạn!');
      setSearchResults(prev => prev.map(u => u.userId === userId ? { ...u, friendshipStatus: 'PENDING' } : u));
      fetchPending();
    } else {
      Alert.alert('Lỗi', res.error || 'Không thể gửi lời mời.');
    }
  };

  const handleAccept = async (id: string) => {
    const res = await apiService.acceptFriendRequest(id);
    if (res.success) {
      Alert.alert('Thành công', 'Đã chấp nhận!');
      setPending(p => p.filter(r => r.friendshipId !== id));
      fetchFriends();
    } else {
      Alert.alert('Lỗi', res.error || 'Lỗi khi xử lý.');
    }
  };

  const handleDecline = async (id: string) => {
    const res = await apiService.declineFriendRequest(id);
    if (res.success) {
      setPending(p => p.filter(r => r.friendshipId !== id));
    } else {
      Alert.alert('Lỗi', res.error || 'Lỗi khi xử lý.');
    }
  };


  const handleUnfriend = (id: string) => {
    Alert.alert('Xác nhận', 'Hủy kết bạn?', [
      { text: 'Không' },
      { text: 'Hủy kết bạn', style: 'destructive', onPress: async () => {
        const res = await apiService.unfriend(id);
        if (res.success) {
          setFriends(f => f.filter(x => x.friendshipId !== id));
        } else {
          Alert.alert('Lỗi', res.error || 'Lỗi khi xử lý.');
        }
      }},
    ]);
  };

  const TABS = [
    { id: 'friends' as Tab, label: 'Bạn bè', icon: 'people-outline' as const, count: friends.length },
    { id: 'requests' as Tab, label: 'Lời mời', icon: 'person-add-outline' as const, count: pending.length, badge: true },
    { id: 'sent' as Tab, label: 'Đã gửi', icon: 'send-outline' as const, count: 0 },
    { id: 'search' as Tab, label: 'Tìm kiếm', icon: 'search-outline' as const, count: 0 },
  ];

  const renderFriendCard = (item: any) => {
    const unreadCount = unreadCounts[item.userId] || 0;
    return (
      <View key={item.friendshipId} style={s.card}>
        <View style={{ position: 'relative' }}>
          <Avatar name={item.fullName} uri={item.avatar_url || item.avatarUrl} size={52} />
          <View style={{
            position: 'absolute', bottom: -2, right: -2,
            width: 14, height: 14, borderRadius: 7,
            backgroundColor: item.isOnline ? '#10B981' : '#94A3B8',
            borderWidth: 2, borderColor: COLORS.border,
            shadowColor: COLORS.border, shadowOffset: { width: 1, height: 1 }, shadowOpacity: 1, shadowRadius: 0
          }} />
          {unreadCount > 0 && (
            <View style={{
              position: 'absolute', top: -5, right: -5, backgroundColor: COLORS.danger,
              minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
              borderWidth: 2, borderColor: COLORS.border
            }}>
              <Text style={{ fontSize: 9, fontWeight: '900', color: 'white' }}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0, paddingLeft: 8 }}>
          <Text style={s.cardName} numberOfLines={1}>{item.fullName || 'Người dùng'}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}>
              <Text style={{ fontSize: 8, fontWeight: '900', color: COLORS.textSecondary }}>
                Bạn từ {item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : 'gần đây'}
              </Text>
            </View>
            {item.isOnline ? (
              <View style={{ backgroundColor: '#ECFDF5', borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' }} />
                <Text style={{ fontSize: 8, fontWeight: '900', color: '#10B981' }}>Đang online</Text>
              </View>
            ) : (
              <View style={{ backgroundColor: 'white', borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}>
                <Text style={{ fontSize: 8, fontWeight: '900', color: COLORS.textSecondary }}>
                  {formatLastActive(item.lastActiveAt)}
                </Text>
              </View>
            )}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Pressable onPress={() => handleOpenChat(item)} style={[s.actionBtn, { backgroundColor: COLORS.primary }]}>
            <DoodleIcon name="chatbubble-ellipses" size={14} color="white" />
          </Pressable>
          <Pressable onPress={() => setProfileModal({ visible: true, friend: item })} style={[s.actionBtn, { backgroundColor: '#EFF6FF' }]}>
            <DoodleIcon name="eye-outline" size={14} color={COLORS.primary} />
          </Pressable>
          <Pressable onPress={() => handleUnfriend(item.friendshipId)} style={[s.actionBtn, { backgroundColor: '#FFF5F5' }]}>
            <DoodleIcon name="trash-outline" size={14} color="#EF4444" />
          </Pressable>
        </View>
      </View>
    );
  };

  const renderRequestCard = (item: any, type: 'received' | 'sent') => (
    <View key={item.friendshipId} style={[s.card, { backgroundColor: type === 'received' ? '#F0F9FF' : 'white' }]}>
      <Avatar name={item.fullName} uri={item.avatar_url || item.avatarUrl} size={44} />
      <View style={{ flex: 1 }}>
        <Text style={s.cardName} numberOfLines={1}>{item.fullName || 'Người dùng'}</Text>
        <Text style={s.cardSub}>{type === 'received' ? '✉️ Muốn kết bạn' : '⏳ Đang chờ...'}</Text>
      </View>
      {type === 'received' ? (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Pressable onPress={() => handleDecline(item.friendshipId)} style={[s.actionBtn, { backgroundColor: '#FFF5F5' }]}>
            <DoodleIcon name="close" size={14} color="#EF4444" />
          </Pressable>
          <Pressable onPress={() => handleAccept(item.friendshipId)} style={[s.actionBtn, { backgroundColor: '#ECFDF5', paddingHorizontal: 12 }]}>
            <DoodleIcon name="checkmark" size={14} color="#10B981" />
            <Text style={{ fontSize: 11, fontWeight: '900', color: '#10B981' }}>Chấp nhận</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={async () => {
          const res = await apiService.unfriend(item.friendshipId);
          if (res.success) {
            setSent(p => p.filter(r => r.friendshipId !== item.friendshipId));
          } else {
            Alert.alert('Lỗi', res.error || 'Không thể hủy lời mời.');
          }
        }} style={[s.actionBtn, { paddingHorizontal: 10 }]}>
          <Text style={{ fontSize: 10, fontWeight: '900', color: COLORS.textSecondary }}>Hủy</Text>
        </Pressable>
      )}
    </View>
  );

  const renderSearchCard = (item: any) => {
    const st = item.friendshipStatus;
    return (
      <View key={item.userId} style={s.card}>
        <Avatar name={item.fullName} uri={item.avatar_url || item.avatarUrl} size={48} />
        <View style={{ flex: 1 }}>
          <Text style={s.cardName} numberOfLines={1}>{item.fullName || 'Người dùng'}</Text>
          <Text style={s.cardSub}>Học viên SpeakVN</Text>
        </View>
        {(!st || st === 'DECLINED') && (
          <Pressable onPress={() => handleSendRequest(item.userId)} style={[s.actionBtn, { backgroundColor: '#FFF7ED', paddingHorizontal: 12 }]}>
            <DoodleIcon name="person-add-outline" size={13} color="#F97316" />
            <Text style={{ fontSize: 11, fontWeight: '900', color: '#F97316' }}>Kết bạn</Text>
          </Pressable>
        )}
        {st === 'PENDING' && <View style={[s.actionBtn, { backgroundColor: '#FEFCE8', paddingHorizontal: 10 }]}><Text style={{ fontSize: 10, fontWeight: '900', color: '#D97706' }}>Đã gửi</Text></View>}
        {st === 'ACCEPTED' && <View style={[s.actionBtn, { backgroundColor: '#ECFDF5', paddingHorizontal: 10 }]}><Text style={{ fontSize: 10, fontWeight: '900', color: '#10B981' }}>Bạn bè</Text></View>}
      </View>
    );
  };

  const EmptyState = ({ icon, title, desc }: { icon: any; title: string; desc: string }) => (
    <View style={s.empty}>
      <View style={s.emptyIcon}><DoodleIcon name={icon} size={30} color={COLORS.primary} /></View>
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyDesc}>{desc}</Text>
    </View>
  );

  return (
    <View style={s.container}>
      <SafeAreaView style={s.safeArea} edges={['top', 'left', 'right']}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%"><Defs><Pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" /></Pattern></Defs><Rect width="100%" height="100%" fill="url(#grid)" /></Svg>
        </View>

        {/* Header */}
        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}><DoodleIcon name="arrow-back" size={20} color={COLORS.text} /></Pressable>
          <View style={s.headerIcon}><DoodleIcon name="people" size={22} color={COLORS.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle}>Cộng Đồng</Text>
            <Text style={s.headerSub}>Gặp gỡ và học tập cùng nhau</Text>
          </View>
          {activeTab !== 'search' && (
            <Pressable onPress={activeTab === 'friends' ? fetchFriends : activeTab === 'requests' ? fetchPending : fetchSent} style={s.backBtn}>
              <DoodleIcon name="refresh-outline" size={18} color={COLORS.text} />
            </Pressable>
          )}
        </View>

        {/* Tabs */}
        <View style={s.tabBar}>
          {TABS.map(tab => (
            <Pressable key={tab.id} onPress={() => setActiveTab(tab.id)} style={[s.tab, activeTab === tab.id && s.tabActive]}>
              <DoodleIcon name={tab.icon} size={14} color={activeTab === tab.id ? 'white' : COLORS.textSecondary} />
              <Text style={[s.tabText, activeTab === tab.id && s.tabTextActive]}>{tab.label}</Text>
              {tab.badge && tab.count > 0 && (
                <View style={s.tabBadge}><Text style={{ fontSize: 8, fontWeight: '900', color: 'white' }}>{tab.count}</Text></View>
              )}
            </Pressable>
          ))}
        </View>

        {/* Content */}
        <View style={{ flex: 1 }}>
          {activeTab === 'search' && (
            <View style={s.searchBar}>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Tìm kiếm học viên..."
                style={s.searchInput}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              <Pressable onPress={handleSearch} style={s.searchBtn}>
                <DoodleIcon name="search" size={16} color="white" />
              </Pressable>
            </View>
          )}

          <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}
            refreshControl={activeTab !== 'search' ? <RefreshControl refreshing={loading} onRefresh={activeTab === 'friends' ? fetchFriends : fetchPending} tintColor={COLORS.primary} /> : undefined}>
            {loading ? (
              <DoodleLoading message="Đang tải..." />
            ) : activeTab === 'friends' ? (
              friends.length > 0 ? friends.map(renderFriendCard) : <EmptyState icon="people-outline" title="Chưa có bạn bè" desc="Hãy tìm kiếm và kết bạn với học viên khác!" />
            ) : activeTab === 'requests' ? (
              pending.length > 0 ? pending.map(i => renderRequestCard(i, 'received')) : <EmptyState icon="person-add-outline" title="Không có lời mời" desc="Khi ai đó gửi lời mời kết bạn, bạn sẽ thấy ở đây." />
            ) : activeTab === 'sent' ? (
              sent.length > 0 ? sent.map(i => renderRequestCard(i, 'sent')) : <EmptyState icon="send-outline" title="Chưa gửi lời mời nào" desc="Tìm kiếm bạn bè và gửi lời mời kết bạn!" />
            ) : (
              hasSearched
                ? (searchResults.length > 0 ? searchResults.map(renderSearchCard) : <EmptyState icon="search-outline" title="Không tìm thấy" desc="Không có học viên nào phù hợp với từ khóa của bạn." />)
                : <EmptyState icon="search-outline" title="Tìm kiếm bạn bè" desc="Nhập tên để tìm kiếm học viên trong cộng đồng SpeakVN." />
            )}
          </ScrollView>
        </View>

        {/* Profile Modal */}
        <FriendProfileModal visible={profileModal.visible} friend={profileModal.friend} onClose={() => setProfileModal({ visible: false, friend: null })} />

        {/* Chat Modal */}
        {activeChatFriend && (
          <ChatModal 
            visible={chatModalVisible} 
            friend={activeChatFriend} 
            onClose={() => {
              setChatModalVisible(false);
              setTimeout(() => setActiveChatFriend(null), 300);
            }} 
          />
        )}
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 2, borderBottomColor: COLORS.border, gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0, elevation: 2 },
  headerIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#EFF6FF', borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  headerTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  headerSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary },
  tabBar: { flexDirection: 'row', backgroundColor: 'white', padding: 8, gap: 6, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 12, gap: 4, position: 'relative' },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 10, fontWeight: '900', color: COLORS.textSecondary },
  tabTextActive: { color: 'white' },
  tabBadge: { position: 'absolute', top: -2, right: -2, backgroundColor: '#EF4444', borderRadius: 8, minWidth: 14, height: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2, borderWidth: 1, borderColor: 'white' },
  searchBar: { flexDirection: 'row', padding: 12, gap: 8 },
  searchInput: { flex: 1, height: 42, backgroundColor: 'white', borderRadius: 14, borderWidth: 2, borderColor: COLORS.border, paddingHorizontal: 14, fontSize: 13, fontWeight: '700', color: COLORS.text },
  searchBtn: { width: 42, height: 42, backgroundColor: COLORS.primary, borderRadius: 14, borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  scroll: { padding: 12, paddingBottom: 32, gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, padding: 12, gap: 10, shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
  cardName: { fontSize: 13, fontWeight: '900', color: COLORS.text },
  cardSub: { fontSize: 10, fontWeight: '700', color: COLORS.textSecondary, marginTop: 2 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 10, borderWidth: 1.5, borderColor: COLORS.border },
  empty: { paddingVertical: 48, alignItems: 'center', gap: 10 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: '#EFF6FF', borderWidth: 2, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
  emptyTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text, textTransform: 'uppercase' },
  emptyDesc: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center', maxWidth: 260 },
});
