import "react-native-gesture-handler";
import React, { useContext } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { createDrawerNavigator } from "@react-navigation/drawer";
import { AuthContext } from "../context/AuthContext";
import { ChatContext } from "../context/ChatContext";
import LoginScreen from "../screens/LoginScreen";
import HomeScreen from "../screens/HomeScreen";
import DoctorScreen from "../screens/DoctorScreen";
import HospitalScreen from "../screens/HospitalScreen";
import {
  ActivityIndicator,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { COLORS, SPACING } from "../constants/theme";
import {
  MessageSquare,
  Plus,
  LogOut,
  Trash2,
  Sparkles,
} from "lucide-react-native";

const Stack = createStackNavigator();
const Drawer = createDrawerNavigator();

function CustomDrawerContent(props) {
  const { user, logout } = useContext(AuthContext);
  const { chats, activeChatId, createNewChat, switchChat, deleteChat } =
    useContext(ChatContext);

  const handleNewChat = () => {
    createNewChat();
    props.navigation.closeDrawer();
  };

  const handleSwitchChat = (chatId) => {
    switchChat(chatId);
    props.navigation.closeDrawer();
  };

  return (
    <View style={dStyles.container}>
      <View style={dStyles.header}>
        <View style={dStyles.headerTop}>
          <View style={dStyles.avatarCircle}>
            <Text style={dStyles.avatarText}>
              {user?.name?.[0]?.toUpperCase() || "U"}
            </Text>
          </View>
          <View style={dStyles.headerInfo}>
            <Text style={dStyles.userName} numberOfLines={1}>
              {user?.name || "User"}
            </Text>
            <Text style={dStyles.userEmail} numberOfLines={1}>
              {user?.email || ""}
            </Text>
          </View>
        </View>
      </View>

      <View style={dStyles.newChatSection}>
        <TouchableOpacity style={dStyles.newChatBtn} onPress={handleNewChat}>
          <Plus size={18} color="white" />
          <Text style={dStyles.newChatText}>New Chat</Text>
        </TouchableOpacity>
      </View>

      <Text style={dStyles.sectionLabel}>Chat History</Text>
      <ScrollView style={dStyles.chatList} showsVerticalScrollIndicator={false}>
        {chats.map((chat) => {
          const isActive = chat.id === activeChatId;
          return (
            <TouchableOpacity
              key={chat.id}
              style={[dStyles.chatItem, isActive && dStyles.chatItemActive]}
              onPress={() => handleSwitchChat(chat.id)}
            >
              <MessageSquare
                size={16}
                color={isActive ? COLORS.primary : COLORS.textLight}
              />
              <Text
                style={[
                  dStyles.chatItemText,
                  isActive && dStyles.chatItemTextActive,
                ]}
                numberOfLines={1}
              >
                {chat.title}
              </Text>
              {chats.length > 1 && (
                <TouchableOpacity
                  onPress={() => deleteChat(chat.id)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={dStyles.deleteBtn}
                >
                  <Trash2 size={14} color={COLORS.textLight} />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={dStyles.bottomSection}>
        <View style={dStyles.divider} />
        <TouchableOpacity style={dStyles.logoutBtn} onPress={logout}>
          <LogOut size={18} color={COLORS.danger} />
          <Text style={dStyles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const dStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 56,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTop: { flexDirection: "row", alignItems: "center" },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.35)",
  },
  avatarText: { fontSize: 20, fontWeight: "bold", color: "white" },
  headerInfo: { marginLeft: 14, flex: 1 },
  userName: { fontSize: 17, fontWeight: "700", color: "white" },
  userEmail: { fontSize: 12, color: "rgba(255,255,255,0.7)", marginTop: 2 },
  newChatSection: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  newChatBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  newChatText: { color: "white", fontSize: 15, fontWeight: "600" },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textLight,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  chatList: { flex: 1, paddingHorizontal: 12 },
  chatItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 2,
  },
  chatItemActive: { backgroundColor: COLORS.primaryLight },
  chatItemText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  chatItemTextActive: { color: COLORS.primary, fontWeight: "600" },
  deleteBtn: { padding: 4 },
  bottomSection: { paddingBottom: 30 },
  divider: { height: 1, backgroundColor: COLORS.border, marginHorizontal: 16 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  logoutText: { fontSize: 15, color: COLORS.danger, fontWeight: "600" },
});

function ChatDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        drawerStyle: { width: 300 },
        headerStyle: {
          backgroundColor: COLORS.primary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: "white",
        headerTitleAlign: "center",
        headerTitleStyle: { fontWeight: "700", fontSize: 17 },
        headerTitle: () => (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Sparkles size={18} color="white" />
            <Text style={{ color: "white", fontWeight: "700", fontSize: 17 }}>
              HealthConnect AI
            </Text>
          </View>
        ),
      }}
    >
      <Drawer.Screen name="Chat" component={HomeScreen} />
    </Drawer.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: COLORS.background,
        }}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <Stack.Group>
            <Stack.Screen name="Main" component={ChatDrawer} />
            <Stack.Screen
              name="Doctors"
              component={DoctorScreen}
              options={{
                headerShown: true,
                title: "Recommended Doctors",
                headerStyle: {
                  backgroundColor: COLORS.primary,
                  elevation: 0,
                  shadowOpacity: 0,
                },
                headerTintColor: "white",
                headerTitleAlign: "center",
                headerTitleStyle: { fontWeight: "700", fontSize: 17 },
              }}
            />
            <Stack.Screen
              name="Hospitals"
              component={HospitalScreen}
              options={{
                headerShown: true,
                title: "Nearby Hospitals",
                headerStyle: {
                  backgroundColor: COLORS.primary,
                  elevation: 0,
                  shadowOpacity: 0,
                },
                headerTintColor: "white",
                headerTitleAlign: "center",
                headerTitleStyle: { fontWeight: "700", fontSize: 17 },
              }}
            />
          </Stack.Group>
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
