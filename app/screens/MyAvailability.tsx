import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db, auth } from "../firebaseConfig";
import { doc, getDoc, updateDoc, collection, query, where, getDocs } from "firebase/firestore";
import { Ionicons } from '@expo/vector-icons';

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHIFTS = ["morning", "afternoon", "evening"];

export default function MyAvailability({ navigation, route }: any) {
  const [availability, setAvailability] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);

  useEffect(() => {
    loadMyData();
  }, []);

  const loadMyData = async () => {
    if (!auth.currentUser?.email) return;
    setLoading(true);

    try {
      let found = false;
      const paramCompanyId = route?.params?.companyId;

      if (paramCompanyId) {
          const empQuery = query(
              collection(db, "companies", paramCompanyId, "employees"), 
              where("email", "==", auth.currentUser.email)
          );
          const empSnap = await getDocs(empQuery);
          
          if (!empSnap.empty) {
              const empDoc = empSnap.docs[0];
              setEmployeeId(empDoc.id);
              setCompanyId(paramCompanyId);
              setAvailability(empDoc.data().availability || {});
              found = true;
          }
      } else {
          // Fallback: Search across all companies
          const companiesSnap = await getDocs(collection(db, "companies"));

          for (const companyDoc of companiesSnap.docs) {
              const empQuery = query(
                  collection(db, "companies", companyDoc.id, "employees"), 
                  where("email", "==", auth.currentUser.email)
              );
              const empSnap = await getDocs(empQuery);
              
              if (!empSnap.empty) {
                  const empDoc = empSnap.docs[0];
                  setEmployeeId(empDoc.id);
                  setCompanyId(companyDoc.id);
                  setAvailability(empDoc.data().availability || {});
                  found = true;
                  break;
              }
          }
      }

      if (!found) {
          Alert.alert("Error", "Could not find your employee record.");
          navigation.goBack();
      }

    } catch (error) {
      console.error("Error loading availability:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const toggleAvailability = async (day: string, shift: string) => {
    if (!employeeId || !companyId) return;

    const currentDayShifts = availability[day] || [];
    const isActive = currentDayShifts.includes(shift);
    
    const updatedDayShifts = isActive
      ? currentDayShifts.filter((s: string) => s !== shift)
      : [...currentDayShifts, shift];

    const newAvailability = {
        ...availability,
        [day]: updatedDayShifts
    };

    // Optimistic update
    setAvailability(newAvailability);

    try {
        await updateDoc(doc(db, "companies", companyId, "employees", employeeId), {
            [`availability.${day}`]: updatedDayShifts
        });
    } catch (error) {
        console.error("Failed to update availability", error);
        Alert.alert("Error", "Failed to save change");
        loadMyData(); // Revert
    }
  };

  if (loading) {
      return (
          <View style={styles.center}>
              <ActivityIndicator size="large" color="#3B82F6" />
          </View>
      );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={20} color="#fff" />
            <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Availability</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={24} color="#3B82F6" />
            <Text style={styles.infoText}>
                Tap the shifts you are available to work. Managers will see this when creating the schedule.
            </Text>
        </View>

        <View style={styles.grid}>
            {DAYS.map(day => (
                <View key={day} style={styles.dayRow}>
                    <Text style={styles.dayLabel}>{day}</Text>
                    <View style={styles.shiftsRow}>
                        {SHIFTS.map(shift => {
                            const active = availability[day]?.includes(shift);
                            return (
                                <TouchableOpacity
                                    key={shift}
                                    style={[styles.shiftChip, active && styles.shiftChipActive]}
                                    onPress={() => toggleAvailability(day, shift)}
                                >
                                    <Text style={[styles.shiftText, active && styles.shiftTextActive]}>
                                        {shift.charAt(0).toUpperCase() + shift.slice(1)}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>
            ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1020' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0B1020' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1F2937' },
  backButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1F2937', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 24, marginRight: 16, borderWidth: 1, borderColor: '#374151' },
  backButtonText: { color: '#fff', marginLeft: 8, fontWeight: '600', fontSize: 14 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  content: { padding: 20 },
  infoBox: { flexDirection: 'row', backgroundColor: '#1F2937', padding: 15, borderRadius: 8, marginBottom: 20, alignItems: 'center', gap: 10 },
  infoText: { color: '#D1D5DB', flex: 1 },
  grid: { gap: 15 },
  dayRow: { backgroundColor: '#1F2937', padding: 15, borderRadius: 12 },
  dayLabel: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  shiftsRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  shiftChip: { 
      paddingVertical: 8, 
      paddingHorizontal: 16, 
      borderRadius: 20, 
      borderWidth: 1, 
      borderColor: '#4B5563',
      backgroundColor: 'transparent'
  },
  shiftChipActive: {
      backgroundColor: '#2563EB',
      borderColor: '#2563EB'
  },
  shiftText: { color: '#9CA3AF', fontWeight: '600' },
  shiftTextActive: { color: '#fff' }
});
