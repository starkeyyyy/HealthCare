import React, { useState, useContext, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { AuthContext } from "../context/AuthContext";
import { ChatContext } from "../context/ChatContext";
import { COLORS, SPACING, SHADOWS } from "../constants/theme";
import {
  Send,
  Camera,
  Image as ImageIcon,
  User,
  Stethoscope,
  Hospital,
  ChevronRight,
  MapPin,
  Award,
  Sparkles,
} from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import client from "../api/client";

export default function HomeScreen() {
  const navigation = useNavigation();
  const { user } = useContext(AuthContext);
  const { activeChat, activeChatId, addMessage } = useContext(ChatContext);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef(null);
  const messages = activeChat?.messages || [];

  const sendMessage = async (text, type = "text", file = null) => {
    if (!text && type === "text" && !file) return;

    const userMsg = {
      id: Date.now().toString(),
      text: file ? "Sent a photo for analysis" : text,
      sender: "user",
    };
    addMessage(activeChatId, userMsg);
    setInput("");
    setLoading(true);

    try {
      let aiMsg;
      console.log("[HomeScreen] sendMessage type:", type, "text:", text?.slice(0, 50));
      if (type === "report") {
        const formData = new FormData();
        if (file) {
          const uri = file.uri;
          const fileName = file.fileName || uri.split("/").pop();
          const match = /\.(\w+)$/.exec(fileName);
          const fileType = match ? `image/${match[1]}` : `image`;
          formData.append("reportFile", {
            uri: Platform.OS === "ios" ? uri.replace("file://", "") : uri,
            type: fileType,
            name: fileName,
          });
        }
        if (text) formData.append("reportText", text);

        console.log("[HomeScreen] Sending report to /ai/analyze-report");
        const { data } = await client.post("/ai/analyze-report", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        console.log("[HomeScreen] Report response:", JSON.stringify(data).slice(0, 200));

        const responseText = `${data.status}\n\n${data.message}${
          data.recommendations?.length
            ? "\n\nRecommendations:\n" +
              data.recommendations.map((r) => `• ${r}`).join("\n")
            : ""
        }${
          data.tips?.length
            ? "\n\nTips:\n" + data.tips.map((t) => `• ${t}`).join("\n")
            : ""
        }`;
        aiMsg = {
          id: (Date.now() + 1).toString(),
          text: responseText,
          sender: "ai",
          status: data.status,
        };
      } else {
        console.log("[HomeScreen] Sending to /ai/suggest with problem:", text?.slice(0, 50));
        const { data } = await client.post("/ai/suggest", { problem: text });
        console.log("[HomeScreen] Suggest response:", JSON.stringify(data).slice(0, 200));

        let responseText;
        if (data.status === "chat") {
          responseText = data.message;
        } else {
          responseText = `${data.condition ? `**${data.condition}** — ` : ""}${data.message || ""}${
            data.dietChanges?.length
              ? "\n\nDiet Changes:\n" + data.dietChanges.map((d) => `• ${d}`).join("\n")
              : ""
          }${
            data.lifestyleChanges?.length
              ? "\n\nLifestyle Changes:\n" + data.lifestyleChanges.map((l) => `• ${l}`).join("\n")
              : ""
          }${
            data.recommendations?.length
              ? "\n\nRecommendations:\n" + data.recommendations.map((r) => `• ${r}`).join("\n")
              : ""
          }${
            data.tips?.length
              ? "\n\nTips:\n" + data.tips.map((t) => `• ${t}`).join("\n")
              : ""
          }`;
        }

        aiMsg = {
          id: (Date.now() + 1).toString(),
          text: responseText,
          sender: "ai",
          status: data.status,
          contentHeader: data.contentHeader,
          doctors: data.doctors || [],
          hospitals: data.hospitals || [],
        };
      }
      addMessage(activeChatId, aiMsg);
    } catch (error) {
      console.error("Chat Error:", error);
      addMessage(activeChatId, {
        id: (Date.now() + 1).toString(),
        text: "I'm having trouble connecting right now. Please try again in a moment.",
        sender: "ai",
      });
    } finally {
      setLoading(false);
      setTimeout(
        () => flatListRef.current?.scrollToEnd({ animated: true }),
        150,
      );
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        alert("Camera permission is needed to scan reports.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 1,
      });
      if (!result.canceled) {
        sendMessage(null, "report", result.assets[0]);
      }
    } catch (err) {
      console.log("Camera Error:", err);
    }
  };

  const pickImage = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        alert("Gallery permission is needed to upload reports.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        quality: 1,
      });
      if (!result.canceled) {
        sendMessage(null, "report", result.assets[0]);
      }
    } catch (err) {
      console.log("Gallery Error:", err);
    }
  };

  const renderDoctorCards = (doctors) => (
    <View style={styles.cardsSection}>
      <View style={styles.cardsSectionHeader}>
        <Stethoscope size={15} color={COLORS.primary} />
        <Text style={styles.cardsSectionTitle}>Recommended Doctors</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cardsScroll}
      >
        {doctors.map((doc, i) => (
          <TouchableOpacity
            key={i}
            style={styles.doctorCard}
            activeOpacity={0.7}
            onPress={() => navigation.navigate("Doctors", { doctors })}
          >
            <View style={styles.docAvatarSmall}>
              <User size={18} color="white" />
            </View>
            <Text style={styles.docCardName} numberOfLines={1}>
              {doc.name}
            </Text>
            <View style={styles.docBadge}>
              <Award size={11} color={COLORS.secondary} />
              <Text style={styles.docCardSpecialty} numberOfLines={1}>
                {doc.specialty}
              </Text>
            </View>
            <View style={styles.cardAction}>
              <Text style={styles.cardActionText}>View</Text>
              <ChevronRight size={13} color={COLORS.primary} />
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderHospitalCards = (hospitals) => (
    <View style={styles.cardsSection}>
      <View style={styles.cardsSectionHeader}>
        <Hospital size={15} color={COLORS.accent} />
        <Text style={[styles.cardsSectionTitle, { color: COLORS.accent }]}>
          Nearby Hospitals
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cardsScroll}
      >
        {hospitals.map((h, i) => (
          <TouchableOpacity
            key={i}
            style={styles.hospitalCard}
            activeOpacity={0.7}
            onPress={() => navigation.navigate("Hospitals", { hospitals })}
          >
            <View style={styles.hospIconSmall}>
              <Hospital size={18} color="white" />
            </View>
            <Text style={styles.hospCardName} numberOfLines={1}>
              {h.name}
            </Text>
            <View style={styles.hospAddrRow}>
              <MapPin size={11} color={COLORS.textLight} />
              <Text style={styles.hospCardAddr} numberOfLines={1}>
                {h.address}
              </Text>
            </View>
            <View style={styles.cardAction}>
              <Text style={[styles.cardActionText, { color: COLORS.accent }]}>
                Map
              </Text>
              <ChevronRight size={13} color={COLORS.accent} />
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderMessage = ({ item }) => {
    if (item.sender === "user") {
      return (
        <View style={styles.userRow}>
          <View style={styles.userBubble}>
            <Text style={styles.userText}>{item.text}</Text>
          </View>
          <View style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>
              {user?.name?.[0]?.toUpperCase() || "U"}
            </Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.aiRow}>
        <View style={styles.aiAvatar}>
          <Sparkles size={14} color="white" />
        </View>
        <View style={styles.aiContent}>
          <View style={styles.aiBubble}>
            <Text style={styles.aiText}>{item.text}</Text>
          </View>
          {item.doctors?.length > 0 && renderDoctorCards(item.doctors)}
          {item.hospitals?.length > 0 && renderHospitalCards(item.hospitals)}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={90}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.chatList}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: false })
          }
          ListHeaderComponent={
            <View style={styles.welcomeBanner}>
              <View style={styles.welcomeIcon}>
                <Sparkles size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.welcomeTitle}>
                Hi, {user?.name?.split(" ")[0] || "there"}!
              </Text>
              <Text style={styles.welcomeSubtext}>
                Describe your symptoms or scan a report to get started
              </Text>
            </View>
          }
        />
        {loading && (
          <View style={styles.typingBar}>
            <View style={styles.typingDots}>
              <View style={[styles.dot, styles.dot1]} />
              <View style={[styles.dot, styles.dot2]} />
              <View style={[styles.dot, styles.dot3]} />
            </View>
            <Text style={styles.typingText}>AI is analyzing...</Text>
          </View>
        )}
        <View style={styles.inputBar}>
          <TouchableOpacity style={styles.iconBtn} onPress={takePhoto}>
            <Camera size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={pickImage}>
            <ImageIcon size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <TextInput
            style={styles.textInput}
            placeholder="Describe your symptoms..."
            placeholderTextColor={COLORS.textLight}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              !input.trim() && !loading && styles.sendBtnDisabled,
            ]}
            onPress={() => sendMessage(input.trim())}
            disabled={loading || !input.trim()}
          >
            {loading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Send size={18} color="white" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  chatList: { paddingHorizontal: 16, paddingBottom: 12 },
  welcomeBanner: {
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  welcomeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 4,
  },
  welcomeSubtext: {
    fontSize: 14,
    color: COLORS.textLight,
    textAlign: "center",
  },
  userRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "flex-end",
    marginBottom: 16,
  },
  userBubble: {
    maxWidth: "75%",
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderBottomRightRadius: 6,
  },
  userText: { fontSize: 15, lineHeight: 21, color: "white" },
  userAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primaryDark,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  userAvatarText: { fontSize: 13, fontWeight: "700", color: "white" },
  aiRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  aiAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    marginTop: 2,
  },
  aiContent: { flex: 1, maxWidth: "85%" },
  aiBubble: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    ...SHADOWS.small,
  },
  aiText: { fontSize: 15, lineHeight: 22, color: COLORS.text },
  cardsSection: { marginTop: 10 },
  cardsSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    marginLeft: 4,
    gap: 6,
  },
  cardsSectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  cardsScroll: { paddingRight: 8 },
  doctorCard: {
    width: 160,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    marginRight: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  docAvatarSmall: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  docCardName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 4,
  },
  docBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 10,
  },
  docCardSpecialty: {
    fontSize: 12,
    color: COLORS.secondary,
    fontWeight: "600",
  },
  cardAction: { flexDirection: "row", alignItems: "center", gap: 2 },
  cardActionText: { fontSize: 12, fontWeight: "600", color: COLORS.primary },
  hospitalCard: {
    width: 175,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    marginRight: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  hospIconSmall: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  hospCardName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 4,
  },
  hospAddrRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginBottom: 10,
  },
  hospCardAddr: { fontSize: 11, color: COLORS.textLight, flex: 1 },
  typingBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 8,
    gap: 8,
  },
  typingDots: { flexDirection: "row", gap: 4 },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.primary,
    opacity: 0.4,
  },
  dot1: { opacity: 0.8 },
  dot2: { opacity: 0.5 },
  dot3: { opacity: 0.3 },
  typingText: { fontSize: 13, color: COLORS.textLight },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 15,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  sendBtnDisabled: { backgroundColor: COLORS.textLight, opacity: 0.4 },
});
