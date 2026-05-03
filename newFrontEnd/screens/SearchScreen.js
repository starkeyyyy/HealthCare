import React, { useState, useEffect, useContext } from "react";
import {
  View, Text, TextInput, StyleSheet, FlatList,
  ActivityIndicator, TouchableOpacity, Dimensions,
} from "react-native";
import MapView, { Marker, Callout } from "react-native-maps";
import * as Location from "expo-location";
import client from "../api/client";
import { COLORS, SPACING, SHADOWS } from "../constants/theme";
import { Search, MapPin, User, Hospital } from "lucide-react-native";

const { width, height } = Dimensions.get("window");

const DEFAULT_LOCATION = {
  latitude: 28.6139, longitude: 77.2090,
  latitudeDelta: 0.1, longitudeDelta: 0.1,
};

export default function SearchScreen() {
  const [location, setLocation] = useState(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const mapRef = React.useRef(null);

  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          let loc = await Location.getCurrentPositionAsync({});
          setLocation(loc.coords);
          mapRef.current?.animateToRegion({ ...loc.coords, latitudeDelta: 0.0922, longitudeDelta: 0.0421 }, 1000);
        }
      } catch (err) {
        console.log("Location Error:", err);
      }
    })();
  }, []);

  const handleSearch = async (text) => {
    setQuery(text);
    if (text.length > 2) {
      setLoading(true);
      try {
        const { data: doctors } = await client.get(`/search/doctors?query=${text}`);
        const { data: hospitals } = await client.get(`/search/hospitals?query=${text}`);
        setResults([...doctors, ...hospitals]);
      } catch (error) {
        console.error("Search error", error);
      } finally {
        setLoading(false);
      }
    } else {
      setResults([]);
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.resultCard}>
      <View style={[styles.cardIcon, { backgroundColor: item.specialty ? "#EFF6FF" : "#F5F3FF" }]}>
        {item.specialty
          ? <User size={22} color={COLORS.primary} />
          : <Hospital size={22} color={COLORS.secondary} />
        }
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName}>{item.name}</Text>
        <Text style={[styles.cardType, { color: item.specialty ? COLORS.primary : COLORS.secondary }]}>
          {item.specialty || "General Hospital"}
        </Text>
        <View style={styles.addressRow}>
          <MapPin size={12} color={COLORS.textLight} />
          <Text style={styles.cardAddress} numberOfLines={1}>{item.address}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Search size={18} color={COLORS.textLight} />
          <TextInput
            placeholder="Doctors, hospitals, specialties..."
            placeholderTextColor={COLORS.textLight}
            style={styles.searchInput}
            value={query}
            onChangeText={handleSearch}
            autoCorrect={false}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(""); setResults([]); }}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.mapContainer}>
        <MapView ref={mapRef} style={styles.map} initialRegion={DEFAULT_LOCATION}>
          {results.map((item) => (
            item.location && (
              <Marker
                key={item.id}
                coordinate={{ latitude: item.location.latitude, longitude: item.location.longitude }}
              >
                <View style={[styles.marker, { backgroundColor: item.specialty ? COLORS.primary : COLORS.secondary }]}>
                  {item.specialty ? <User size={14} color="white" /> : <Hospital size={14} color="white" />}
                </View>
                <Callout>
                  <View style={styles.callout}>
                    <Text style={styles.calloutTitle}>{item.name}</Text>
                    <Text style={styles.calloutSub}>{item.specialty || "Hospital"}</Text>
                  </View>
                </Callout>
              </Marker>
            )
          ))}
          {location && (
            <Marker coordinate={location}>
              <View style={styles.userMarker}>
                <View style={styles.userMarkerInner} />
              </View>
            </Marker>
          )}
        </MapView>
      </View>

      <View style={styles.listSection}>
        <Text style={styles.listTitle}>
          {results.length > 0 ? `${results.length} results found` : query.length > 2 ? "No results" : "Search to find providers"}
        </Text>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 20 }} />
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              query.length > 2 ? (
                <Text style={styles.emptyText}>No results for "{query}"</Text>
              ) : (
                <Text style={styles.emptyText}>Type at least 3 characters to search</Text>
              )
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F4FF" },
  searchSection: {
    backgroundColor: "white", padding: SPACING.md,
    borderBottomWidth: 1, borderColor: COLORS.border,
  },
  searchBar: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#F1F5F9", borderRadius: 14,
    paddingHorizontal: 14, height: 46,
    borderWidth: 1, borderColor: COLORS.border,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 15, color: COLORS.text },
  clearBtn: { color: COLORS.textLight, fontSize: 16, paddingHorizontal: 4 },
  mapContainer: { height: height * 0.32 },
  map: { flex: 1 },
  marker: { padding: 7, borderRadius: 16, borderWidth: 2, borderColor: "white" },
  userMarker: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: "rgba(37,99,235,0.2)",
    justifyContent: "center", alignItems: "center",
  },
  userMarkerInner: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  callout: { padding: 6, minWidth: 120 },
  calloutTitle: { fontWeight: "700", fontSize: 13, color: COLORS.text },
  calloutSub: { fontSize: 12, color: COLORS.textLight },
  listSection: {
    flex: 1, backgroundColor: "white",
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingTop: SPACING.md, marginTop: -16,
  },
  listTitle: {
    fontSize: 14, fontWeight: "600", color: COLORS.textLight,
    paddingHorizontal: SPACING.lg, marginBottom: 8,
  },
  list: { paddingHorizontal: SPACING.md, paddingBottom: 20 },
  resultCard: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#F8FAFC", borderRadius: 16,
    padding: 12, marginBottom: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  cardIcon: {
    width: 46, height: 46, borderRadius: 14,
    justifyContent: "center", alignItems: "center",
    marginRight: 12,
  },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: "700", color: COLORS.text },
  cardType: { fontSize: 13, fontWeight: "600", marginTop: 2 },
  addressRow: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  cardAddress: { fontSize: 12, color: COLORS.textLight, marginLeft: 4, flex: 1 },
  emptyText: { textAlign: "center", color: COLORS.textLight, marginTop: 30, fontSize: 14 },
});
