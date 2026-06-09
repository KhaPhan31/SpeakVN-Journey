import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, View, Text, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform, ActivityIndicator, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import Svg, { Path, Defs, Pattern, Rect } from 'react-native-svg';
import { COLORS } from '@/utils/constants';
import { apiService } from '@/services/api';
import GameRulesModal from '@/components/game/GameRulesModal';
import { audioService } from '@/services/audio';
import { Audio } from 'expo-av';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  highlightedWords?: string[];
  incorrectWords?: string[];
  plusPoints?: number;
  minusPoints?: number;
  bonusPoints?: number;
}

const TARGET_SOUNDS: Record<string, string[]> = {
  N_L: ['n', 'l'],
  S_X: ['s', 'x'],
  D_GI_R: ['d', 'gi', 'r'],
  TR_CH: ['tr', 'ch'],
};

const SCENARIOS: Record<string, string[]> = {
  N_L: ['Bạn đang mua nước mắm ở chợ', 'Bạn hỏi đường đến nhà sách', 'Bạn gọi món ăn có nhiều từ N/L'],
  S_X: ['Bạn đang hỏi mua xe đạp', 'Bạn xin phép thầy giáo', 'Bạn mô tả buổi sáng của mình'],
  D_GI_R: ['Bạn giới thiệu gia đình', 'Bạn hỏi đường đến rừng', 'Bạn kể về giáo viên yêu thích'],
  TR_CH: ['Bạn kể về trường học', 'Bạn mua trái cây ở chợ', 'Bạn mô tả trẻ em chơi đùa'],
};

const GAME_RULES_CONFIG = {
  title: 'Mô phỏng hội thoại',
  icon: 'chatbubble-ellipses-outline',
  iconColor: '#10b981',
  description: 'Trò chuyện với AI bằng giọng nói để luyện phát âm trong ngữ cảnh thực',
  rules: [
    'Chọn 1 kịch bản hội thoại để bắt đầu',
    'Chạm vào nút micro để bắt đầu thu âm giọng nói của bạn',
    'Nói xong chạm lại để dừng và hệ thống sẽ tự động chấm điểm',
    'Cố gắng nói các từ chứa phụ âm đang luyện tập',
  ],
  scoring: [
    'Mỗi từ đúng phụ âm mục tiêu: +2 điểm',
    'Mỗi từ sai chính tả hoặc nhầm phụ âm: -2 điểm',
    'Nói được 3+ từ đúng trong một câu: +5 điểm thưởng',
    'Hoàn thành đủ 10 lượt hội thoại: +10 điểm thưởng',
  ],
  tips: [
    'Phát âm to, rõ ràng và chuẩn phụ âm mục tiêu',
    'Nói câu dài và tự nhiên để đạt điểm số tối đa',
  ],
};

function findTargetWords(text: string, pairType: string): string[] {
  const sounds = TARGET_SOUNDS[pairType] || [];
  const words = text.toLowerCase().split(/\s+/);
  return words
    .map(word => word.replace(/[.,!?;:]/g, ''))
    .filter(word => word && sounds.some(s => word.startsWith(s)));
}

export default function ConversationScreen() {
  const router = useRouter();
  const { pair } = useLocalSearchParams<{ pair: string }>();
  const pairType = pair || 'N_L';

  const [started, setStarted] = useState(false);
  const [showRules, setShowRules] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [turnCount, setTurnCount] = useState(0);
  const [targetWordCount, setTargetWordCount] = useState(0);
  const [score, setScore] = useState(0);
  const [scoreEffect, setScoreEffect] = useState<{ text: string; isNegative: boolean } | null>(null);

  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [inputMode, setInputMode] = useState<'voice' | 'keyboard'>('voice');

  useEffect(() => {
    return () => {
      if (recording) {
        recording.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, [recording]);

  const scrollViewRef = useRef<ScrollView>(null);
  
  const [loadingScenarios, setLoadingScenarios] = useState(true);
  const [apiScenarios, setApiScenarios] = useState<string[]>([]);

  const fetchScenarios = async () => {
    setLoadingScenarios(true);
    try {
      const res = await apiService.getMinigameScenarios(pairType);
      if (res.success && res.data) {
        const mapped = res.data.map((item: any) => item.questionData?.scenario || item.scenario || '').filter(Boolean);
        setApiScenarios(mapped.length > 0 ? mapped : SCENARIOS[pairType] || []);
      } else {
        setApiScenarios(SCENARIOS[pairType] || []);
      }
    } catch {
      setApiScenarios(SCENARIOS[pairType] || []);
    } finally {
      setLoadingScenarios(false);
    }
  };

  useEffect(() => {
    fetchScenarios();
  }, [pairType]);

  const scenarios = apiScenarios.length > 0 ? apiScenarios : (SCENARIOS[pairType] || SCENARIOS.N_L);

  useEffect(() => {
    if (scrollViewRef.current) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  useEffect(() => {
    if (scoreEffect) {
      const t = setTimeout(() => setScoreEffect(null), 3000);
      return () => clearTimeout(t);
    }
  }, [scoreEffect]);

  const handleStart = async (scenario: string) => {
    setStarted(true);
    setMessages([]);
    setTurnCount(0);
    setTargetWordCount(0);
    setScore(0);
    setLoading(true);

    try {
      const res = await apiService.sendMinigameConversation(pairType, `Xin chào! ${scenario}`, []);
      const reply = res.data?.reply ?? 'Xin chào! Tôi có thể giúp gì cho bạn?';
      setMessages([
        { role: 'user', content: scenario, highlightedWords: [] },
        { role: 'assistant', content: reply },
      ]);
      setTurnCount(1);
    } catch {
      Alert.alert('Lỗi', 'Không thể kết nối AI');
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(rec);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
      Alert.alert('Lỗi', 'Không thể truy cập microphone.');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    setIsRecording(false);
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      return uri;
    } catch (e) {
      console.error('Failed to stop recording', e);
      Alert.alert('Lỗi', 'Không thể dừng ghi âm.');
    }
  };

  const handleSpeechSubmitted = async (uri: string) => {
    setIsTranscribing(true);
    setLoading(true);
    try {
      const res = await apiService.analyzePronunciation(uri, 'hội thoại', pairType);
      if (res.success && res.data) {
        const transcribed = res.data.azureTranscript || res.data.transcription || '';
        const cleanTranscribed = transcribed.trim();
        if (!cleanTranscribed) {
          Alert.alert('Không nhận diện được', 'Không nghe rõ giọng nói của bạn, vui lòng thử lại.');
          return;
        }
        await processMessageSubmit(cleanTranscribed);
      } else {
        throw new Error(res.error || 'ASR transcription error');
      }
    } catch (error: any) {
      console.error('Speech submission failed:', error);
      Alert.alert('Lỗi', 'Không thể xử lý giọng nói. Vui lòng kiểm tra kết nối mạng.');
    } finally {
      setIsTranscribing(false);
      setLoading(false);
    }
  };

  const processMessageSubmit = async (textToSend: string) => {
    setLoading(true);
    const clientFound = findTargetWords(textToSend, pairType);
    const tempUserMsg: ChatMessage = {
      role: 'user',
      content: textToSend,
      highlightedWords: clientFound,
      incorrectWords: [],
      plusPoints: 0,
      minusPoints: 0,
      bonusPoints: 0,
    };
    
    setMessages(prev => [...prev, tempUserMsg]);
    
    try {
      const history = [...messages, tempUserMsg].map(m => ({ role: m.role, content: m.content }));
      const res = await apiService.sendMinigameConversation(pairType, textToSend, history.slice(0, -1));
      
      const reply = res.data?.reply ?? 'Tôi không hiểu lắm, bạn nói lại được không?';
      const rawCorrect = (res.data as any)?.correctWords || [];
      const rawIncorrect = (res.data as any)?.incorrectWords || [];
      
      const correctWords = rawCorrect.map((w: string) => w.toLowerCase().replace(/[.,!?;:\s]/g, '')).filter(Boolean);
      const incorrectWords = rawIncorrect.map((w: string) => w.toLowerCase().replace(/[.,!?;:\s]/g, '')).filter(Boolean);
      
      const words = textToSend.split(/\s+/);
      const matchedCorrect: string[] = [];
      const matchedIncorrect: string[] = [];
      
      words.forEach(word => {
        const cleanWord = word.toLowerCase().replace(/[.,!?;:\s]/g, '');
        if (!cleanWord) return;
        
        const isCorrect = correctWords.some((cw: string) => cw === cleanWord);
        const isIncorrect = incorrectWords.some((iw: string) => iw === cleanWord);
        const isTarget = TARGET_SOUNDS[pairType]?.some(sound => cleanWord.startsWith(sound));
        
        if (isCorrect) {
          matchedCorrect.push(cleanWord);
        } else if (isIncorrect || (isTarget && !isCorrect)) {
          matchedIncorrect.push(cleanWord);
        }
      });
      
      const plusPoints = matchedCorrect.length * 2;
      const minusPoints = matchedIncorrect.length * 2;
      const bonusPoints = matchedCorrect.length >= 3 ? 5 : 0;
      const netPoints = plusPoints - minusPoints + bonusPoints;
      
      setTargetWordCount(prev => prev + matchedCorrect.length);
      setScore(prev => Math.max(0, prev + netPoints));
      
      setScoreEffect({
        text: netPoints >= 0 
          ? `+${netPoints} điểm!${bonusPoints > 0 ? ' (Bonus +5)' : ''}` 
          : `${netPoints} điểm!`,
        isNegative: netPoints < 0,
      });
      
      setMessages(prev => {
        const next = [...prev];
        const lastUserIdx = next.length - 1;
        if (lastUserIdx >= 0 && next[lastUserIdx].role === 'user') {
          next[lastUserIdx] = {
            ...next[lastUserIdx],
            highlightedWords: matchedCorrect,
            incorrectWords: matchedIncorrect,
            plusPoints,
            minusPoints,
            bonusPoints,
          };
        }
        next.push({ role: 'assistant', content: reply });
        return next;
      });
      
      setTurnCount(prev => {
        const next = prev + 1;
        if (next >= 10) {
          setScore(s => s + 10);
          setScoreEffect({
            text: `+10 điểm! (Bonus hoàn thành +10)`,
            isNegative: false,
          });
        }
        return next;
      });
    } catch (err) {
      console.error('Failed to get reply:', err);
      Alert.alert('Lỗi', 'Không thể kết nối AI');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || loading) return;
    setInputValue('');
    await processMessageSubmit(trimmed);
  };

  const renderMessageContent = (msg: ChatMessage) => {
    if (msg.role === 'user') {
      const correctWords = msg.highlightedWords || [];
      const incorrectWords = msg.incorrectWords || [];
      const words = msg.content.split(/(\s+)/);
      
      return (
        <View style={{ width: '100%' }}>
          <Text style={{ color: 'white', fontSize: 14, fontFamily: 'Nunito-Bold', lineHeight: 22 }}>
            {words.map((word, idx) => {
              const cleanWord = word.toLowerCase().replace(/[.,!?;:\s]/g, '');
              if (!cleanWord) return word;
              
              const isIncorrect = incorrectWords.includes(cleanWord);
              const isCorrect = correctWords.includes(cleanWord);
              
              if (isIncorrect) {
                return (
                  <Text key={idx} style={{ backgroundColor: '#fca5a5', color: '#7f1d1d', fontFamily: 'Nunito-Black', paddingHorizontal: 4, borderRadius: 4 }}>
                    {word}
                  </Text>
                );
              }
              
              if (isCorrect) {
                return (
                  <Text key={idx} style={{ backgroundColor: '#a7f3d0', color: '#065f46', fontFamily: 'Nunito-Black', paddingHorizontal: 4, borderRadius: 4 }}>
                    {word}
                  </Text>
                );
              }
              
              return word;
            })}
          </Text>
          
          {((msg.plusPoints !== undefined && msg.plusPoints > 0) || (msg.minusPoints !== undefined && msg.minusPoints > 0) || (msg.bonusPoints !== undefined && msg.bonusPoints > 0)) ? (
            <View style={{ marginTop: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)' }}>
              {msg.plusPoints !== undefined && msg.plusPoints > 0 && (
                <Text style={{ fontSize: 10, fontFamily: 'Nunito-Bold', color: '#a7f3d0' }}>+{msg.plusPoints} điểm ({correctWords.length} từ đúng)</Text>
              )}
              {msg.minusPoints !== undefined && msg.minusPoints > 0 && (
                <Text style={{ fontSize: 10, fontFamily: 'Nunito-Bold', color: '#fca5a5' }}>-{msg.minusPoints} điểm ({incorrectWords.length} từ sai)</Text>
              )}
              {msg.bonusPoints !== undefined && msg.bonusPoints > 0 && (
                <Text style={{ fontSize: 10, fontFamily: 'Nunito-Bold', color: '#fef08a' }}>+{msg.bonusPoints} điểm thưởng (3+ từ)</Text>
              )}
              <Text style={{ fontSize: 11, fontFamily: 'Nunito-Black', color: 'white', marginTop: 4 }}>
                Tổng lượt: {((msg.plusPoints || 0) - (msg.minusPoints || 0) + (msg.bonusPoints || 0)) >= 0 ? '+' : ''}
                {(msg.plusPoints || 0) - (msg.minusPoints || 0) + (msg.bonusPoints || 0)} điểm
              </Text>
            </View>
          ) : null}
        </View>
      );
    }
    return (
      <Text style={{ color: COLORS.text, fontSize: 14, fontFamily: 'Nunito-Bold', lineHeight: 20 }}>
        {msg.content}
      </Text>
    );
  };

  if (showRules) return (
    <View style={s.container}>
      <GameRulesModal
        visible={showRules}
        config={GAME_RULES_CONFIG}
        onStart={() => setShowRules(false)}
        onClose={() => router.back()}
      />
    </View>
  );

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <View style={s.container}>
        <SafeAreaView style={{ flex: 1 }}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%"><Defs><Pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><Path d="M 40 0 L 0 0 0 40" fill="none" stroke={COLORS.border} strokeWidth="0.5" opacity="0.1" /></Pattern></Defs><Rect width="100%" height="100%" fill="url(#g)" /></Svg>
          </View>

          {/* Header */}
          <View style={s.header}>
            <Pressable onPress={() => { audioService.playClickSound(); router.back(); }} style={s.backBtn}>
              <DoodleIcon name="close" size={20} color={COLORS.text} />
            </Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={s.headerTitle}>Hội thoại AI</Text>
              <Text style={s.headerSub}>{pairType}</Text>
            </View>
            <View style={s.scoreBadge}>
              <Text style={s.scoreText}>⭐ {score}</Text>
            </View>
          </View>

          {/* Score Effect Indicator */}
          {scoreEffect && (
            <View style={[s.scoreEffectContainer, scoreEffect.isNegative ? s.scoreEffectNeg : s.scoreEffectPos]}>
              <Text style={s.scoreEffectText}>{scoreEffect.text}</Text>
            </View>
          )}

          {!started ? (
            /* Choose scenario */
            loadingScenarios ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={COLORS.primary} />
              </View>
            ) : (
              <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
                <View style={s.scenarioIntroCard}>
                  <DoodleIcon name="chatbubbles" size={32} color="#10b981" />
                  <Text style={s.introTitle}>CHỌN KỊCH BẢN HỘI THOẠI</Text>
                  <Text style={s.introDesc}>AI sẽ dẫn dắt hội thoại. Hãy cố gắng trả lời bằng các từ chứa âm đang luyện để nhận thêm điểm!</Text>
                </View>

                <View style={{ gap: 12 }}>
                  {scenarios.map((sc, i) => (
                    <Pressable key={i} onPress={() => { audioService.playClickSound(); handleStart(sc); }} style={s.scenarioCard}>
                      <View style={s.numBadge}><Text style={s.numBadgeText}>{i + 1}</Text></View>
                      <Text style={s.scenarioText}>{sc}</Text>
                      <DoodleIcon name="chevron-forward" size={16} color={COLORS.textSecondary} />
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            )
          ) : (
            /* Chat environment */
            <View style={{ flex: 1 }}>
              {/* Chat info bar */}
              <View style={s.infoBar}>
                <Text style={s.infoText}>Lượt: <Text style={{ fontFamily: 'Nunito-Black' }}>{turnCount}/10</Text></Text>
                <Text style={s.infoText}>Từ mục tiêu: <Text style={{ fontFamily: 'Nunito-Black', color: '#10b981' }}>{targetWordCount}</Text></Text>
              </View>

              {/* Messages list */}
              <ScrollView ref={scrollViewRef} contentContainerStyle={s.chatList}>
                {messages.map((msg, i) => {
                  const isUser = msg.role === 'user';
                  return (
                    <View key={i} style={[s.msgBubble, isUser ? s.msgUser : s.msgAI]}>
                      {renderMessageContent(msg)}
                    </View>
                  );
                })}
                {loading && (
                  <View style={[s.msgBubble, s.msgAI, { paddingVertical: 8 }]}>
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  </View>
                )}
              </ScrollView>

              {/* Input section */}
              <View style={s.inputContainer}>
                {turnCount >= 10 ? (
                  <View style={{ alignItems: 'center', padding: 10 }}>
                    <Text style={{ fontSize: 13, fontFamily: 'Nunito-Black', color: COLORS.text, marginBottom: 8 }}>HỘI THOẠI ĐÃ KẾT THÚC!</Text>
                    <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
                      <Pressable style={[s.actionBtn, { backgroundColor: COLORS.primary }]} onPress={() => { audioService.playClickSound(); setStarted(false); setShowRules(true); }}>
                        <Text style={s.actionBtnText}>CHƠI LẠI</Text>
                      </Pressable>
                      <Pressable style={[s.actionBtn, { backgroundColor: 'white', borderColor: COLORS.border, borderWidth: 2 }]} onPress={() => { audioService.playClickSound(); router.back(); }}>
                        <Text style={[s.actionBtnText, { color: COLORS.text }]}>QUAY LẠI LOBBY</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  inputMode === 'voice' ? (
                    <View style={{ gap: 10 }}>
                      {isTranscribing ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, gap: 10 }}>
                          <ActivityIndicator size="small" color={COLORS.primary} />
                          <Text style={{ fontFamily: 'Nunito-Bold', fontSize: 12, color: COLORS.textSecondary }}>Đang phân tích giọng nói...</Text>
                        </View>
                      ) : (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          {/* Toggle mode button */}
                          <Pressable 
                            onPress={() => { audioService.playClickSound(); setInputMode('keyboard'); }}
                            style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <DoodleIcon name="keyboard" size={20} color={COLORS.text} />
                          </Pressable>

                          {/* Mic action button */}
                          <Pressable
                            onPress={async () => {
                              audioService.playClickSound();
                              if (isRecording) {
                                const uri = await stopRecording();
                                if (uri) {
                                  handleSpeechSubmitted(uri);
                                }
                              } else {
                                await startRecording();
                              }
                            }}
                            style={[
                              { flex: 1, height: 44, borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
                              isRecording 
                                ? { backgroundColor: '#fee2e2', borderColor: '#ef4444' } 
                                : { backgroundColor: '#e0f2fe', borderColor: COLORS.border }
                            ]}
                          >
                            {isRecording ? (
                              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#ef4444' }} />
                            ) : (
                              <DoodleIcon name="mic" size={18} color="#0284c7" />
                            )}
                            <Text style={[
                              { fontFamily: 'Nunito-Black', fontSize: 13 },
                              isRecording ? { color: '#ef4444' } : { color: '#0284c7' }
                            ]}>
                              {isRecording ? 'Đang nghe... Chạm để GỬI' : 'CHẠM ĐỂ BẬT MIC NÓI'}
                            </Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  ) : (
                    <View style={s.inputRow}>
                      {/* Toggle mode button */}
                      <Pressable 
                        onPress={() => { audioService.playClickSound(); setInputMode('voice'); }}
                        style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <DoodleIcon name="mic" size={20} color={COLORS.text} />
                      </Pressable>

                      <TextInput
                        value={inputValue}
                        onChangeText={setInputValue}
                        placeholder={`Nhập tin nhắn bằng âm ${pairType}...`}
                        style={s.textInput}
                        editable={!loading}
                      />
                      <Pressable onPress={() => { audioService.playClickSound(); handleSend(); }} disabled={loading || !inputValue.trim()} style={s.sendBtn}>
                        <DoodleIcon name="send" size={18} color="white" />
                      </Pressable>
                    </View>
                  )
                )}
              </View>
            </View>
          )}
        </SafeAreaView>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 10, borderBottomWidth: 1.5, borderColor: COLORS.border },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border },
  headerTitle: { fontFamily: 'Nunito-Black', fontSize: 16, color: COLORS.text },
  headerSub: { fontFamily: 'Nunito-Bold', fontSize: 11, color: COLORS.textSecondary },
  scoreBadge: { backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  scoreText: { fontFamily: 'Nunito-Black', fontSize: 13 },
  scenarioIntroCard: { backgroundColor: 'white', borderRadius: 20, borderWidth: 2.5, borderColor: COLORS.border, padding: 20, alignItems: 'center', shadowColor: COLORS.border, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 1 },
  introTitle: { fontFamily: 'Nunito-Black', fontSize: 14, color: COLORS.text, marginTop: 8, marginBottom: 4 },
  introDesc: { fontFamily: 'Nunito-Bold', fontSize: 11, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 16 },
  scenarioCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'white', borderRadius: 16, borderWidth: 2, borderColor: COLORS.border, padding: 14, shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
  numBadge: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#ecfdf5', borderWidth: 1.5, borderColor: '#10b981', alignItems: 'center', justifyContent: 'center' },
  numBadgeText: { fontFamily: 'Nunito-Black', fontSize: 12, color: '#10b981' },
  scenarioText: { fontFamily: 'Nunito-Bold', fontSize: 13, color: COLORS.text, flex: 1 },
  infoBar: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: 'white', borderBottomWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: 20, paddingVertical: 8 },
  infoText: { fontFamily: 'Nunito-Bold', fontSize: 11, color: COLORS.textSecondary },
  chatList: { padding: 16, gap: 12 },
  msgBubble: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderWidth: 1.5, borderColor: COLORS.border },
  msgUser: { alignSelf: 'flex-end', backgroundColor: COLORS.primary, borderBottomRightRadius: 2 },
  msgAI: { alignSelf: 'flex-start', backgroundColor: 'white', borderBottomLeftRadius: 2 },
  inputContainer: { backgroundColor: 'white', borderTopWidth: 2, borderColor: COLORS.border, padding: 12 },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  textInput: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: '#cbd5e1', paddingHorizontal: 12, fontSize: 13, fontFamily: 'Nunito-Bold', backgroundColor: '#f8fafc' },
  sendBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: COLORS.border },
  restartBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border },
  restartBtnText: { fontFamily: 'Nunito-Black', fontSize: 11, color: 'white' },
  actionBtn: { flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  actionBtnText: { fontFamily: 'Nunito-Black', fontSize: 12, color: 'white' },
  scoreEffectContainer: { position: 'absolute', top: 60, right: 16, zIndex: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1.5, shadowColor: COLORS.border, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3 },
  scoreEffectPos: { backgroundColor: '#ecfdf5', borderColor: '#10b981' },
  scoreEffectNeg: { backgroundColor: '#fef2f2', borderColor: '#ef4444' },
  scoreEffectText: { fontFamily: 'Nunito-Black', fontSize: 11 },
});
