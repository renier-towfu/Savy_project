import React, { useState, useRef } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useAssistantStore } from '../store';
import { COLORS, FONTS, RADIUS, SHADOW } from '../utils/theme';

const SUGGESTIONS = [
  "What's my balance?",
  "How much did I spend?",
  "What's my top category?",
  "Show budget status",
  "What's my savings rate?",
  "Show my goals",
  "Financial health score?",
  "Monthly summary",
];

export default function AssistantScreen() {
  const { messages, processing, sendMessage, clearMessages } = useAssistantStore();
  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;
    setInput('');
    await sendMessage(text);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Finance Assistant</Text>
            <Text style={styles.subtitle}>Ask anything about your finances</Text>
          </View>
          <TouchableOpacity style={styles.clearBtn} onPress={clearMessages}>
            <Text style={styles.clearBtnText}>Clear</Text>
          </TouchableOpacity>
        </View>

        {/* Messages */}
        <ScrollView
          ref={scrollRef}
          style={styles.messages}
          contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.length === 0 && (
            <View style={styles.welcome}>
              <Text style={styles.welcomeIcon}>🤖</Text>
              <Text style={styles.welcomeTitle}>PocketPilot Assistant</Text>
              <Text style={styles.welcomeText}>
                Ask me about your balance, spending, budgets, goals, or financial health.
              </Text>
              <View style={styles.suggestions}>
                {SUGGESTIONS.map(s => (
                  <TouchableOpacity key={s} style={styles.suggestionChip} onPress={() => { setInput(s); }}>
                    <Text style={styles.suggestionText}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {messages.map(msg => (
            <View key={msg.id} style={[styles.bubble, msg.role === 'user' ? styles.userBubble : styles.aiBubble]}>
              {msg.role === 'assistant' && <Text style={styles.aiLabel}>🤖 PocketPilot</Text>}
              <Text style={[styles.bubbleText, msg.role === 'user' && { color: '#fff' }]}>
                {msg.content}
              </Text>
              <Text style={[styles.bubbleTime, msg.role === 'user' && { color: 'rgba(255,255,255,0.6)' }]}>
                {new Date(msg.timestamp).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          ))}

          {processing && (
            <View style={[styles.bubble, styles.aiBubble]}>
              <Text style={styles.aiLabel}>🤖 PocketPilot</Text>
              <Text style={styles.typing}>Thinking...</Text>
            </View>
          )}
        </ScrollView>

        {/* Input row */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="Ask about your finances..."
            placeholderTextColor={COLORS.textMuted}
            onSubmitEditing={handleSend}
            returnKeyType="send"
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || processing) && { opacity: 0.5 }]}
            onPress={handleSend}
            disabled={!input.trim() || processing}
          >
            <Text style={styles.sendBtnText}>→</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: COLORS.bg },
  header:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: COLORS.card, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  title:           { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.text, fontWeight: '800' },
  subtitle:        { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },
  clearBtn:        { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: COLORS.bg },
  clearBtnText:    { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.textMuted },
  messages:        { flex: 1 },
  welcome:         { alignItems: 'center', paddingTop: 16, paddingBottom: 8 },
  welcomeIcon:     { fontSize: 48, marginBottom: 12 },
  welcomeTitle:    { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.text, fontWeight: '700', marginBottom: 8 },
  welcomeText:     { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: 20, lineHeight: 20 },
  suggestions:     { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  suggestionChip:  { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: COLORS.card, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, ...SHADOW.xs },
  suggestionText:  { fontFamily: FONTS.body, fontSize: 13, color: COLORS.accent },
  bubble:          { maxWidth: '85%', marginBottom: 12, padding: 12, borderRadius: RADIUS.md },
  userBubble:      { backgroundColor: COLORS.accent, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  aiBubble:        { backgroundColor: COLORS.card, alignSelf: 'flex-start', borderBottomLeftRadius: 4, ...SHADOW.xs },
  aiLabel:         { fontFamily: FONTS.heading, fontSize: 11, color: COLORS.accent, fontWeight: '700', marginBottom: 4 },
  bubbleText:      { fontFamily: FONTS.body, fontSize: 14, color: COLORS.text, lineHeight: 20 },
  bubbleTime:      { fontFamily: FONTS.body, fontSize: 10, color: COLORS.textMuted, marginTop: 4, textAlign: 'right' },
  typing:          { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, fontStyle: 'italic' },
  inputRow:        { flexDirection: 'row', alignItems: 'flex-end', padding: 12, backgroundColor: COLORS.card, borderTopWidth: 1, borderTopColor: COLORS.border, gap: 8 },
  textInput:       { flex: 1, backgroundColor: COLORS.bg, borderRadius: RADIUS.sm, paddingHorizontal: 14, paddingVertical: 10, fontFamily: FONTS.body, fontSize: 14, color: COLORS.text, maxHeight: 100 },
  sendBtn:         { backgroundColor: COLORS.accent, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sendBtnText:     { color: '#fff', fontSize: 20, fontWeight: '700' },
});
