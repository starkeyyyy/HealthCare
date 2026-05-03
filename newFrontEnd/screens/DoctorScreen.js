import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  TouchableOpacity,
  Linking,
} from "react-native";
import { COLORS, SPACING, SHADOWS } from "../constants/theme";
import {
  User,
  Phone,
  Search,
  Award,
  MapPin,
  Stethoscope,
} from "lucide-react-native";
import client from "../api/client";

export default function DoctorScreen({ route }) {
  const recommendedDoctors = route.params?.doctors;
  const [doctors, setDoctors] = useState(recommendedDoctors || []);
  const [loading, setLoading] = useState(!recommendedDoctors);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!recommendedDoctors) {
      fetchDoctors();
    }
  }, []);

  const fetchDoctors = async (query = "") => {
    try {
      const { data } = await client.get(`/search/doctors?query=${query}`);
      setDoctors(data);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text) => {
    setSearch(text);
    fetchDoctors(text);
  };

  const renderDoctor = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <View style={styles.avatarCircle}>
          <Stethoscope size={24} color="white" />
        </View>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <View style={styles.badge}>
          <Award size={13} color={COLORS.secondary} />
          <Text style={styles.specialty}>{item.specialty}</Text>
        </View>
        <View style={styles.row}>
          <MapPin size={13} color={COLORS.textLight} />
          <Text style={styles.address} numberOfLines={2}>
            {item.address}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.callBtn}
        onPress={() => Linking.openURL(`tel:${item.professionNumber}`)}
      >
        <Phone size={18} color="white" />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {recommendedDoctors && (
        <View style={styles.recBanner}>
          <Stethoscope size={16} color={COLORS.primary} />
          <Text style={styles.recText}>
            AI recommended {recommendedDoctors.length} doctor
            {recommendedDoctors.length > 1 ? "s" : ""} for your symptoms
          </Text>
        </View>
      )}

      {!recommendedDoctors && (
        <View style={styles.searchSection}>
          <View style={styles.searchBar}>
            <Search size={18} color={COLORS.textLight} />
            <TextInput
              placeholder="Search by name or specialty..."
              placeholderTextColor={COLORS.textLight}
              style={styles.searchInput}
              value={search}
              onChangeText={handleSearch}
            />
          </View>
        </View>
      )}

      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
          style={{ marginTop: 60 }}
        />
      ) : (
        <FlatList
          data={doctors}
          keyExtractor={(item, index) => (item.id || index).toString()}
          renderItem={renderDoctor}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <User size={48} color={COLORS.border} />
              <Text style={styles.empty}>No doctors found.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  recBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  recText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
    flex: 1,
  },
  searchSection: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, color: COLORS.text },
  list: { padding: SPACING.md },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 18,
    marginBottom: 12,
    ...SHADOWS.small,
  },
  cardLeft: { marginRight: 14 },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  info: { flex: 1 },
  name: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 4,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    gap: 5,
  },
  specialty: { fontSize: 13, color: COLORS.secondary, fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  address: { fontSize: 12, color: COLORS.textLight, flex: 1, lineHeight: 17 },
  callBtn: {
    backgroundColor: COLORS.accent,
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  emptyContainer: { alignItems: "center", marginTop: 60 },
  empty: { color: COLORS.textLight, fontSize: 16, marginTop: 12 },
});
