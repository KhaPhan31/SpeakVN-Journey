import React from 'react';
import {
  Modal, StyleSheet, View, Text, Pressable, ScrollView
} from 'react-native';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { COLORS } from '@/utils/constants';
import { audioService } from '@/services/audio';

export interface GameRulesConfig {
  title: string;
  icon: string; // Ionicons name
  iconColor: string; // Hex color
  description: string;
  rules: string[];
  scoring: string[];
  tips?: string[];
}

interface GameRulesModalProps {
  visible: boolean;
  config: GameRulesConfig;
  onStart: () => void;
  onClose?: () => void;
}

export default function GameRulesModal({ visible, config, onStart, onClose }: GameRulesModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={s.overlay}>
        <View style={s.card}>
          {/* Close button */}
          {onClose && (
            <Pressable 
              onPress={() => {
                audioService.playClickSound();
                onClose();
              }} 
              style={s.closeBtn}
            >
              <DoodleIcon name="close" size={18} color={COLORS.text} />
            </Pressable>
          )}

          {/* Header */}
          <View style={s.header}>
            <View style={[s.iconBox, { backgroundColor: config.iconColor }]}>
              <DoodleIcon name={config.icon as any} size={26} color="white" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{config.title}</Text>
              <Text style={s.desc}>{config.description}</Text>
            </View>
          </View>

          <ScrollView style={s.content} showsVerticalScrollIndicator={false}>
            {/* Rules */}
            <View style={s.section}>
              <View style={s.sectionHeader}>
                <DoodleIcon name="trophy-outline" size={16} color="#38bdf8" />
                <Text style={s.sectionTitle}>LUẬT CHƠI</Text>
              </View>
              <View style={{ gap: 8 }}>
                {config.rules.map((rule, idx) => (
                  <View key={idx} style={s.ruleRow}>
                    <View style={s.ruleNum}>
                      <Text style={s.ruleNumText}>{idx + 1}</Text>
                    </View>
                    <Text style={s.ruleText}>{rule}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Scoring */}
            <View style={s.section}>
              <View style={s.sectionHeader}>
                <DoodleIcon name="flash-outline" size={16} color="#fb923c" />
                <Text style={s.sectionTitle}>CÁCH TÍNH ĐIỂM</Text>
              </View>
              <View style={s.scoreBox}>
                {config.scoring.map((sc, idx) => (
                  <View key={idx} style={s.scoreRow}>
                    <View style={s.bullet} />
                    <Text style={s.scoreText}>{sc}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Tips */}
            {config.tips && config.tips.length > 0 && (
              <View style={[s.section, { marginBottom: 20 }]}>
                <View style={s.sectionHeader}>
                  <DoodleIcon name="bulb-outline" size={16} color="#10b981" />
                  <Text style={s.sectionTitle}>MẸO</Text>
                </View>
                <View style={s.tipsBox}>
                  {config.tips.map((tip, idx) => (
                    <View key={idx} style={s.scoreRow}>
                      <View style={[s.bullet, { backgroundColor: '#10b981' }]} />
                      <Text style={[s.scoreText, { color: '#065f46' }]}>{tip}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Action button */}
          <Pressable 
            onPress={() => {
              audioService.playClickSound();
              onStart();
            }} 
            style={s.startBtn}
          >
            <DoodleIcon name="flash" size={18} color="white" style={{ marginRight: 6 }} />
            <Text style={s.startBtnText}>BẮT ĐẦU CHƠI!</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 32,
    borderWidth: 3,
    borderColor: COLORS.border,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
    shadowColor: COLORS.border,
    shadowOffset: { width: 4, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
    marginTop: 8,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  title: {
    fontFamily: 'Nunito-Black',
    fontSize: 18,
    color: COLORS.text,
  },
  desc: {
    fontFamily: 'Nunito-Bold',
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  sectionTitle: {
    fontFamily: 'Nunito-Black',
    fontSize: 10,
    color: COLORS.textSecondary,
    letterSpacing: 1,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 10,
  },
  ruleNum: {
    width: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  ruleNumText: {
    fontFamily: 'Nunito-Black',
    fontSize: 10,
    color: 'white',
  },
  ruleText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
    color: COLORS.text,
    flex: 1,
    lineHeight: 18,
  },
  scoreBox: {
    backgroundColor: '#fffbeb',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#fef3c7',
    padding: 12,
    gap: 6,
  },
  tipsBox: {
    backgroundColor: '#f0fdf4',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#dcfce7',
    padding: 12,
    gap: 6,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fb923c',
  },
  scoreText: {
    fontFamily: 'Nunito-Bold',
    fontSize: 12,
    color: '#b45309',
    flex: 1,
    lineHeight: 16,
  },
  startBtn: {
    flexDirection: 'row',
    height: 50,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.border,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    marginTop: 10,
  },
  startBtnText: {
    fontFamily: 'Nunito-Black',
    fontSize: 14,
    color: 'white',
    letterSpacing: 0.5,
  },
});
