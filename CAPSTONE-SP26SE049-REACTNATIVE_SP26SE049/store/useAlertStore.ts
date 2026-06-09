import { create } from 'zustand';

export interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface AlertState {
  visible: boolean;
  title: string;
  subtitle: string;
  message: string;
  icon: string; // 'warning' | 'info' | 'success' | 'error' | 'eye'
  buttons: AlertButton[];
  alert: (
    title: string,
    message: string,
    buttons?: AlertButton[],
    options?: { subtitle?: string; icon?: string }
  ) => void;
  close: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  visible: false,
  title: '',
  subtitle: '',
  message: '',
  icon: 'warning',
  buttons: [],
  alert: (title, message, buttons, options) => {
    set({
      visible: true,
      title: title || 'Thông báo',
      subtitle: options?.subtitle || 'CẢNH BÁO HỆ THỐNG',
      message: message || '',
      icon: options?.icon || 'warning',
      buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'Đồng ý' }],
    });
  },
  close: () => {
    set({ visible: false });
  },
}));
