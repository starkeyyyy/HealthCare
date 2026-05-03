import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
  Platform,
} from "react-native";
import MapView, { Marker, Polyline, Callout } from "react-native-maps";
import * as Location from "expo-location";
import { COLORS, SPACING, SHADOWS } from "../constants/theme";
import {
  Search,
  Hospital,
  MapPin,
  Navigation,
  Phone,
  X,
} from "lucide-react-native";
import client from "../api/client";

const { height, width } = Dimensions.get("window");

const DEFAULT_LOCATION = {
  latitude: 28.6139,
  longitude: 77.209,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};

export default function HospitalScreen({ route }) {
  const recommendedHospitals = route.params?.hospitals;
  const [location, setLocation] = useState(null);
  const [query, setQuery] = useState("");
  const [hospitals, setHospitals] = useState(recommendedHospitals || []);
  const [loading, setLoading] = useState(!recommendedHospitals);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const mapRef = useRef(null);
  const flatListRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          let loc = await Location.getCurrentPositionAsync({});
          setLocation(loc.coords);
          mapRef.current?.animateToRegion(
            { ...loc.coords, latitudeDelta: 0.1, longitudeDelta: 0.1 },
            1000,
          );
        }
      } catch (err) {
        console.log("Location Error:", err);
      }
      if (!recommendedHospitals) {
        fetchHospitals();
      }
    })();
  }, []);

  const fetchHospitals = async (text = "") => {
    setLoading(true);
    try {
      const { data } = await client.get(`/search/hospitals?query=${text}`);
      setHospitals(data);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateDistance = (lat2, lon2) => {
    if (!location) return null;
    const R = 6371;
    const dLat = ((lat2 - location.latitude) * Math.PI) / 180;
    const dLon = ((lon2 - location.longitude) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((location.latitude * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1);
  };

  const handleCardPress = (item, index) => {
    setSelectedHospital(item);
    mapRef.current?.animateToRegion(
      {
        latitude: item.location.latitude,
        longitude: item.location.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      },
      500,
    );
    flatListRef.current?.scrollToIndex({
      index,
      animated: true,
      viewPosition: 0.5,
    });
  };

  const renderHospital = ({ item, index }) => {
    const dist = calculateDistance(
      item.location.latitude,
      item.location.longitude,
    );
    const isSelected = selectedHospital?.id === item.id;
    return (
      <TouchableOpacity
        style={[styles.card, isSelected && styles.selectedCard]}
        onPress={() => handleCardPress(item, index)}
        activeOpacity={0.8}
      >
        <View style={styles.cardIconRow}>
          <View
            style={[
              styles.cardIconWrap,
              isSelected && styles.cardIconWrapActive,
            ]}
          >
            <Hospital size={22} color="white" />
          </View>
          {dist && (
            <View
              style={[styles.distChip, isSelected && styles.distChipActive]}
            >
              <Navigation
                size={10}
                color={isSelected ? "white" : COLORS.primary}
              />
              <Text
                style={[
                  styles.distChipText,
                  isSelected && styles.distChipTextActive,
                ]}
              >
                {dist} km
              </Text>
            </View>
          )}
        </View>
        <Text
          style={[styles.cardName, isSelected && styles.cardNameActive]}
          numberOfLines={1}
        >
          {item.name}
        </Text>
        <Text style={styles.cardDesc} numberOfLines={2}>
          {item.description}
        </Text>
        <View style={styles.cardFooter}>
          <MapPin size={12} color={COLORS.textLight} />
          <Text style={styles.cardAddr} numberOfLines={1}>
            {item.address}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {recommendedHospitals && (
        <View style={styles.recBanner}>
          <View style={styles.recDot} />
          <Text style={styles.recText}>
            AI recommended {recommendedHospitals.length} hospital
            {recommendedHospitals.length > 1 ? "s" : ""} for your condition
          </Text>
        </View>
      )}

      <View style={styles.mapSection}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={DEFAULT_LOCATION}
          mapPadding={{ top: 10, right: 10, bottom: 10, left: 10 }}
        >
          {hospitals.map((h, index) => {
            const isActive = selectedHospital?.id === h.id;
            return (
              <Marker
                key={h.id}
                coordinate={{
                  latitude: h.location.latitude,
                  longitude: h.location.longitude,
                }}
                onPress={() => handleCardPress(h, index)}
              >
                <View style={[styles.pin, isActive && styles.pinActive]}>
                  <Hospital size={isActive ? 16 : 12} color="white" />
                </View>
                <Callout tooltip>
                  <View style={styles.tooltip}>
                    <Text style={styles.tooltipTitle} numberOfLines={1}>
                      {h.name}
                    </Text>
                    <Text style={styles.tooltipAddr} numberOfLines={1}>
                      {h.address}
                    </Text>
                  </View>
                </Callout>
              </Marker>
            );
          })}
          {location && (
            <Marker coordinate={location} anchor={{ x: 0.5, y: 0.5 }}>
              <View style={styles.userPin}>
                <View style={styles.userPinDot} />
              </View>
            </Marker>
          )}
          {selectedHospital && location && (
            <Polyline
              coordinates={[
                { latitude: location.latitude, longitude: location.longitude },
                {
                  latitude: selectedHospital.location.latitude,
                  longitude: selectedHospital.location.longitude,
                },
              ]}
              strokeColor={COLORS.primary}
              strokeWidth={3}
              lineDashPattern={[6, 4]}
            />
          )}
        </MapView>

        {selectedHospital && (
          <View style={styles.mapOverlay}>
            <View style={styles.mapOverlayCard}>
              <Hospital size={16} color={COLORS.primary} />
              <Text style={styles.mapOverlayName} numberOfLines={1}>
                {selectedHospital.name}
              </Text>
              <TouchableOpacity
                onPress={() => setSelectedHospital(null)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <X size={16} color={COLORS.textLight} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <View style={styles.bottomSheet}>
        <View style={styles.sheetHandle}>
          <View style={styles.handleBar} />
        </View>

        {!recommendedHospitals && (
          <View style={styles.searchRow}>
            <View style={styles.searchBar}>
              <Search size={17} color={COLORS.textLight} />
              <TextInput
                placeholder="Search hospitals..."
                placeholderTextColor={COLORS.textLight}
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={() => fetchHospitals(query)}
                returnKeyType="search"
              />
              {query.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setQuery("");
                    fetchHospitals("");
                  }}
                >
                  <X size={16} color={COLORS.textLight} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            {recommendedHospitals
              ? "Recommended Facilities"
              : "Nearby Facilities"}
          </Text>
          <Text style={styles.listCount}>{hospitals.length} found</Text>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
            style={{ marginTop: 30 }}
          />
        ) : (
          <FlatList
            ref={flatListRef}
            data={hospitals}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderHospital}
            contentContainerStyle={styles.list}
            horizontal
            showsHorizontalScrollIndicator={false}
            onScrollToIndexFailed={() => {}}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Hospital size={40} color={COLORS.border} />
                <Text style={styles.emptyText}>No hospitals found</Text>
              </View>
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  // Banner
  recBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 10,
  },
  recDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
  },
  recText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#065F46",
    flex: 1,
  },

  // Map
  mapSection: { height: height * 0.42, position: "relative" },
  map: { ...StyleSheet.absoluteFillObject },

  pin: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "white",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: { elevation: 6 },
    }),
  },
  pinActive: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    borderWidth: 3.5,
  },

  tooltip: {
    backgroundColor: "white",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 120,
    maxWidth: 200,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
      },
      android: { elevation: 4 },
    }),
  },
  tooltipTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 2,
  },
  tooltipAddr: {
    fontSize: 11,
    color: COLORS.textLight,
  },

  userPin: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(8,145,178,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  userPinDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: "white",
  },

  // Map overlay
  mapOverlay: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
  },
  mapOverlayCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    ...SHADOWS.medium,
  },
  mapOverlayName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
  },

  // Bottom sheet
  bottomSheet: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    marginTop: -24,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: { elevation: 8 },
    }),
  },
  sheetHandle: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
  },

  // Search
  searchRow: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, color: COLORS.text },

  // List header
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
  },
  listCount: {
    fontSize: 13,
    color: COLORS.textLight,
    fontWeight: "500",
  },

  // Cards
  list: { paddingHorizontal: 16, paddingBottom: 16 },
  card: {
    width: width * 0.7,
    maxWidth: 280,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    marginRight: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    ...Platform.select({
      ios: {
        shadowColor: "#0891B2",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: { elevation: 4 },
    }),
  },
  selectedCard: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: COLORS.primaryLight,
  },
  cardIconRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  cardIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  cardIconWrapActive: {
    backgroundColor: COLORS.primary,
  },
  distChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 4,
  },
  distChipActive: {
    backgroundColor: COLORS.primary,
  },
  distChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.primary,
  },
  distChipTextActive: {
    color: "white",
  },
  cardName: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 6,
  },
  cardNameActive: {
    color: COLORS.primaryDark,
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 5,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cardAddr: {
    fontSize: 12,
    color: COLORS.textLight,
    flex: 1,
    lineHeight: 17,
  },

  // Empty
  emptyWrap: { alignItems: "center", paddingTop: 30, paddingHorizontal: 40 },
  emptyText: {
    fontSize: 15,
    color: COLORS.textLight,
    marginTop: 10,
  },
});
