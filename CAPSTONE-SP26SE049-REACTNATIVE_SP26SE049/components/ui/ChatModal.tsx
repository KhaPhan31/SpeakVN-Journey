import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { useChat, formatMessageTime } from '@/hooks/useChat';
import { COLORS } from '@/utils/constants';
import { useGameStore } from '@/store/useGameStore';
import { storageService } from '@/services/storage';
import { Avatar } from './Avatar';
import { formatLastActive } from '@/utils/date';

interface ChatModalProps {
  visible: boolean;
  onClose: () => void;
  friend: any;
}

export default function ChatModal({ visible, onClose, friend }: ChatModalProps) {
  const { user } = useGameStore();
  const [token, setToken] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    storageService.getAccessToken().then(setToken);
  }, []);

  const friendId = friend?.userId || friend?.id;
  const friendName = friend?.fullName || friend?.name || 'Bạn bè';
  const friendAvatar = friend?.avatar_url || friend?.avatarUrl || friend?.avatar;

  const {
    messages,
    isConnected,
    isLoadingHistory,
    connectionState,
    sendMessage,
    lastMyMessageIndex,
  } = useChat({
    currentUserId: user?.id,
    friendId,
    accessToken: token,
  });

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const handleSend = () => {
    if (!inputValue.trim() || !isConnected) return;
    sendMessage(inputValue);
    setInputValue('');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <KeyboardAvoidingView
        style={styles.modalContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.avatarContainer}>
                <Avatar uri={friendAvatar} name={friendName} size={42} />
              </View>
              <View>
                <Text style={styles.headerTitle}>{friendName}</Text>
                <View style={styles.statusBadge}>
                  <View style={[styles.statusDotActive, { backgroundColor: friend?.isOnline ? '#10B981' : '#94A3B8' }]} />
                  <Text style={[styles.statusTextActive, { color: friend?.isOnline ? '#10B981' : COLORS.textSecondary }]}>
                    {friend?.isOnline ? 'Đang hoạt động' : formatLastActive(friend?.lastActiveAt)}
                  </Text>
                </View>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <DoodleIcon name="close" size={22} color={COLORS.text} />
            </Pressable>
          </View>

          {/* Messages Wrapper with Grid Background */}
          <View style={styles.messagesContainerWrapper}>
            <View style={StyleSheet.absoluteFillObject}>
              <Svg width="100%" height="100%">
                <Defs>
                  <Pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" />
                  </Pattern>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#grid)" />
              </Svg>
            </View>

            <ScrollView
              ref={scrollViewRef}
              style={styles.messagesContainer}
              contentContainerStyle={styles.messagesContent}
              showsVerticalScrollIndicator={false}
            >
              {isLoadingHistory ? (
                <ActivityIndicator size="small" color={COLORS.primary} style={styles.loader} />
              ) : messages.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <View style={styles.emptyIconContainer}>
                    <DoodleIcon name="chatbubbles" size={36} color={COLORS.primary} />
                  </View>
                  <Text style={styles.emptyTitle}>Bắt đầu trò chuyện</Text>
                  <Text style={styles.emptySubtitle}>Hãy gửi lời chào đến {friendName}</Text>
                </View>
              ) : (
                messages.map((m, idx) => {
                  const isMine = m.senderId === user?.id;
                  const timeLabel = formatMessageTime(m.timestamp);
                  const showRead = isMine && idx === lastMyMessageIndex && m.status === 'READ';

                  return (
                    <View
                      key={`${m.timestamp}-${idx}`}
                      style={[
                        styles.messageWrapper,
                        isMine ? styles.messageWrapperRight : styles.messageWrapperLeft
                      ]}
                    >
                      {!isMine && (
                        <View style={styles.bubbleAvatarWrapper}>
                          <Avatar uri={friendAvatar} name={friendName} size={28} />
                        </View>
                      )}
                      <View style={[styles.messageRow, isMine ? styles.messageRowRight : styles.messageRowLeft]}>
                        <View
                          style={[
                            styles.messageBubble,
                            isMine ? styles.messageBubbleRight : styles.messageBubbleLeft,
                          ]}
                        >
                          <Text style={[styles.messageText, isMine && styles.messageTextRight]}>
                            {m.content}
                          </Text>
                        </View>
                        
                        <View style={styles.metaRow}>
                          {timeLabel ? (
                            <Text style={styles.timeText}>{timeLabel}</Text>
                          ) : null}
                          {showRead && (
                            <View style={styles.readStatusContainer}>
                              <DoodleIcon name="checkmark-done" size={10} color={COLORS.primary} />
                              <Text style={styles.readStatusText}>Đã xem</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>

          {/* Input Area */}
          <View style={styles.inputArea}>
            <TextInput
              style={[styles.input, !isConnected && styles.inputDisabled]}
              value={inputValue}
              onChangeText={setInputValue}
              placeholder={
                isConnected
                  ? 'Nhập tin nhắn...'
                  : connectionState === 'error'
                  ? 'Kết nối thất bại'
                  : 'Đang kết nối...'
              }
              placeholderTextColor={COLORS.textSecondary}
              editable={isConnected}
              onSubmitEditing={handleSend}
            />
            <Pressable
              style={({ pressed }) => [
                styles.sendButton,
                (!isConnected || !inputValue.trim()) && styles.sendButtonDisabled,
                pressed && styles.sendButtonPressed
              ]}
              onPress={handleSend}
              disabled={!isConnected || !inputValue.trim()}
            >
              <DoodleIcon name="send" size={18} color="white" />
            </Pressable>
          </View>

          {!isConnected && (
            <View style={styles.connectionStatus}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: connectionState === 'error' ? COLORS.danger : COLORS.primary },
                ]}
              />
              <Text style={styles.statusText}>
                {connectionState === 'error' ? 'Mất kết nối. Đang thử lại...' : 'Đang kết nối...'}
              </Text>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(38, 61, 91, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    height: '85%',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: COLORS.border,
    borderBottomWidth: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarContainer: {
    padding: 2,
    backgroundColor: 'white',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  statusDotActive: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  statusTextActive: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10B981',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  messagesContainerWrapper: {
    flex: 1,
    position: 'relative',
    backgroundColor: COLORS.background,
  },
  messagesContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
  },
  loader: {
    marginTop: 20,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 80,
    opacity: 0.8,
  },
  emptyIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: COLORS.border,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },
  emptySubtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  messageWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    maxWidth: '85%',
  },
  messageWrapperRight: {
    alignSelf: 'flex-end',
  },
  messageWrapperLeft: {
    alignSelf: 'flex-start',
    gap: 8,
  },
  bubbleAvatarWrapper: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
  },
  messageRow: {
    alignItems: 'flex-start',
  },
  messageRowRight: {
    alignItems: 'flex-end',
  },
  messageRowLeft: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  messageBubbleRight: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  messageBubbleLeft: {
    backgroundColor: 'white',
    borderBottomLeftRadius: 4,
    shadowColor: COLORS.border,
    shadowOffset: { width: -2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  messageText: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '700',
  },
  messageTextRight: {
    color: 'white',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  timeText: {
    fontSize: 9,
    color: COLORS.textSecondary,
    fontWeight: '700',
  },
  readStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  readStatusText: {
    fontSize: 9,
    color: COLORS.primary,
    fontWeight: '900',
  },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 2,
    borderTopColor: COLORS.border,
    gap: 12,
  },
  input: {
    flex: 1,
    height: 48,
    backgroundColor: COLORS.background,
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    color: COLORS.text,
    fontWeight: '700',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 0,
  },
  inputDisabled: {
    opacity: 0.5,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  sendButtonDisabled: {
    opacity: 0.5,
    backgroundColor: '#94A3B8',
    shadowOffset: { width: 0, height: 0 },
  },
  sendButtonPressed: {
    shadowOffset: { width: 0, height: 0 },
    transform: [{ translateX: 3 }, { translateY: 3 }],
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    backgroundColor: 'white',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: 'bold',
  },
});
