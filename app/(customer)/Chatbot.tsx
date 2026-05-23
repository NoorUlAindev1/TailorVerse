import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import { getAuth } from "firebase/auth";
import { COLORS } from "../theme/colors";

export default function Chatbot() {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const auth = getAuth();

 const API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  // 🔥 LOAD CHAT PER USER
  useEffect(() => {
    loadMessages();
  }, []);

  const loadMessages = async () => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    const saved = await AsyncStorage.getItem(`chat_${userId}`);
    if (saved) setMessages(JSON.parse(saved));
  };

  const saveMessages = async (msgs: any[]) => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    await AsyncStorage.setItem(`chat_${userId}`, JSON.stringify(msgs));
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg = {
      id: Date.now().toString(),
      text: input,
      sender: "user",
    };

    const updated = [...messages, userMsg];
    setMessages(updated);
    saveMessages(updated);

    setInput("");
    setLoading(true);

    try {
      const res = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "openai/gpt-4o-mini",
            messages: [
              {
                role: "system",
                content:
                  "You are a tailoring assistant. Ask step by step questions.",
              },
              ...updated.map((m) => ({
                role: m.sender === "user" ? "user" : "assistant",
                content: m.text,
              })),
            ],
          }),
        }
      );

      const data = await res.json();
      const reply =
        data?.choices?.[0]?.message?.content || "Something went wrong";

      const botMsg = {
        id: Date.now().toString(),
        text: reply,
        sender: "bot",
      };

      const finalMsgs = [...updated, botMsg];
      setMessages(finalMsgs);
      saveMessages(finalMsgs);
    } catch {
      const err = {
        id: Date.now().toString(),
        text: "Error, try again",
        sender: "bot",
      };

      const finalMsgs = [...updated, err];
      setMessages(finalMsgs);
      saveMessages(finalMsgs);
    }

    setLoading(false);
  };

  const renderItem = ({ item }: any) => (
    <View
      style={[
        styles.msg,
        item.sender === "user" ? styles.userMsg : styles.botMsg,
      ]}
    >
      <Text
        style={item.sender === "user" ? styles.userText : styles.botText}
      >
        {item.text}
      </Text>
    </View>
  );

 return (
  <SafeAreaView style={styles.container}>
    
    {/* HEADER */}
    <LinearGradient
      colors={[COLORS.gradientStart, COLORS.gradientEnd]}
      style={styles.header}
    >
      <TouchableOpacity onPress={() => router.back()}>
        <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
      </TouchableOpacity>

      <View style={{ alignItems: "center" }}>
        <Text style={styles.headerText}>AI Tailor Assistant</Text>
        <Text style={styles.subText}>
          Your Personal Tailoring Guide
        </Text>
      </View>

      <MaterialCommunityIcons name="robot-outline" size={26} color="#fff" />
    </LinearGradient>

    {/* 🔥 CENTER CARD (WILL NOT MOVE NOW) */}
    {messages.length === 0 && (
      <View style={styles.centerBox}>
        <View style={styles.bigCard}>

          <View style={{ flex: 1 }}>
            <Text style={styles.bigTitle}>Welcome! 👋</Text>

            <Text style={styles.bigText}>
              I will help you place your stitching order step by step.
            </Text>

            <TouchableOpacity style={styles.tryBtn}>
              <Text style={styles.tryText}>
                ✨ Try: I want to stitch a suit
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.imageWrapper}>
            <Image
              source={require("../../assets/images/chatbotback.png")}
              style={styles.image}
            />
          </View>

        </View>
      </View>
    )}

    {/* CHAT */}
    <FlatList
      data={messages}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{
        padding: 12,
        paddingBottom: 120,
      }}
      style={{ flex: 1 }}
    />

    {loading && <ActivityIndicator color={COLORS.primary} />}

    {/* 🔥 ONLY INPUT MOVES */}
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={80}
      style={styles.inputWrapper}
    >
      <View style={styles.inputBox}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Type your message..."
          style={{ flex: 1 }}
        />

        <TouchableOpacity onPress={sendMessage}>
          <MaterialCommunityIcons
            name="send"
            size={22}
            color={COLORS.primary}
          />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>

  </SafeAreaView>
);
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    padding: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },

  headerText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },

  subText: {
    color: "#eee",
    fontSize: 12,
  },

  centerBox: {
    flex: 1,
    justifyContent: "center",
    padding: 16,
  },

  bigCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 20,
    elevation: 6,
    alignItems: "center",
  },

  imageWrapper: {
    width: 110,
    height: 150,
    borderRadius: 80,
    borderWidth: 3,
    borderColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  image: {
    width: 90,
    height: 130,
    resizeMode: "contain",
  },

  bigTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },

  bigText: {
    marginTop: 6,
    color: "#555",
  },

  tryBtn: {
    marginTop: 12,
    backgroundColor: "#f1e2d2",
    padding: 10,
    borderRadius: 20,
    alignSelf: "flex-start",
  },

  tryText: {
    color: COLORS.primary,
  },

  msg: {
    padding: 12,
    marginVertical: 6,
    borderRadius: 12,
    maxWidth: "75%",
  },

  userMsg: {
    backgroundColor: COLORS.primary,
    alignSelf: "flex-end",
  },

  botMsg: {
    backgroundColor: "#EAD8C5",
    alignSelf: "flex-start",
  },

  userText: { color: "#fff" },
  botText: { color: "#000" },

  inputWrapper: {
    position: "absolute",
    bottom: 10,
    left: 10,
    right: 10,
  },

  inputBox: {
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 25,
    alignItems: "center",
    elevation: 5,
  },
});