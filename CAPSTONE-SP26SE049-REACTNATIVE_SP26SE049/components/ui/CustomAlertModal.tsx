import React from 'react';
import { Modal, StyleSheet, Text, View, Pressable } from 'react-native';
import { useAlertStore } from '@/store/useAlertStore';
import { DoodleIcon } from './DoodleIcon';

export function CustomAlertModal() {
  const { visible, title, subtitle, message, icon, buttons, close } = useAlertStore();

  if (!visible) return null;

  const getIconName = (type: string) => {
    switch (type) {
      case 'success': return 'checkmark-circle';
      case 'error': return 'alert-circle';
      case 'info': return 'information-circle';
      case 'eye': return 'eye';
      default: return 'warning';
    }
  };

  const getIconColor = (type: string) => {
    switch (type) {
      case 'success': return '#10B981';
      case 'error': return '#EF4444';
      case 'info': return '#3B82F6';
      case 'eye': return '#D97706';
      default: return '#F59E0B';
    }
  };

  const getIconBgColor = (type: string) => {
    switch (type) {
      case 'success': return '#ECFDF5';
      case 'error': return '#FEF2F2';
      case 'info': return '#EFF6FF';
      case 'eye': return '#FFFBEB';
      default: return '#FFFBEB';
    }
  };

  const getMsgBgColor = (type: string) => {
    switch (type) {
      case 'error': return '#FEF2F2';
      case 'success': return '#ECFDF5';
      default: return '#FFFBEB';
    }
  };

  const getMsgBorderColor = (type: string) => {
    switch (type) {
      case 'error': return '#FCA5A5';
      case 'success': return '#6EE7B7';
      default: return '#FDE68A';
    }
  };

  const getMsgTextColor = (type: string) => {
    switch (type) {
      case 'error': return '#991B1B';
      case 'success': return '#065F46';
      default: return '#78350F';
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
    >
      <Pressable style={styles.overlay} onPress={close}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          {/* Header Row */}
          <View style={styles.headerRow}>
            <View style={[styles.iconContainer, { backgroundColor: getIconBgColor(icon), borderColor: getIconColor(icon) }]}>
              <DoodleIcon name={getIconName(icon)} size={24} color={getIconColor(icon)} />
            </View>
            
            <View style={styles.headerText}>
              <Text style={styles.title} numberOfLines={1}>{title}</Text>
              <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
            </View>

            <Pressable style={styles.closeBtn} onPress={close}>
              <DoodleIcon name="close" size={16} color="#4B5563" />
            </Pressable>
          </View>

          {/* Message Content Box */}
          <View style={[
            styles.messageBox, 
            { 
              backgroundColor: getMsgBgColor(icon), 
              borderColor: getMsgBorderColor(icon) 
            }
          ]}>
            <Text style={[styles.messageText, { color: getMsgTextColor(icon) }]}>
              {message}
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.btnRow}>
            {buttons.map((btn, index) => {
              const isCancel = btn.style === 'cancel' || (buttons.length > 1 && index === 0);
              return (
                <Pressable
                  key={index}
                  style={[
                    styles.btn,
                    isCancel ? styles.btnCancel : styles.btnConfirm,
                  ]}
                  onPress={() => {
                    close();
                    if (btn.onPress) btn.onPress();
                  }}
                >
                  <Text style={isCancel ? styles.btnTextCancel : styles.btnTextConfirm}>
                    {btn.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: 'white',
    width: '100%',
    maxWidth: 400,
    borderRadius: 28,
    borderWidth: 3.5,
    borderColor: '#1f2937',
    padding: 20,
    shadowColor: '#1f2937',
    shadowOffset: { width: 5, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Nunito-Black',
    color: '#1f2937',
  },
  subtitle: {
    fontSize: 11,
    fontFamily: 'Nunito-Bold',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
  },
  messageBox: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 16,
    marginTop: 18,
    marginBottom: 22,
  },
  messageText: {
    fontSize: 14,
    fontFamily: 'Nunito-Bold',
    lineHeight: 22,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  btn: {
    flex: 1,
    height: 52,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 5.5,
  },
  btnCancel: {
    backgroundColor: 'white',
  },
  btnConfirm: {
    backgroundColor: '#49B6E5',
  },
  btnTextCancel: {
    fontSize: 15,
    fontFamily: 'Nunito-Black',
    color: '#4B5563',
  },
  btnTextConfirm: {
    fontSize: 15,
    fontFamily: 'Nunito-Black',
    color: 'white',
  },
});
