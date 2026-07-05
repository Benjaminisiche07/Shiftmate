import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Alert } from 'react-native';
import { auth, db } from '../firebaseConfig';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function ViewSchedule({ navigation }: any) {
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMyShifts();
  }, []);

  const loadMyShifts = async () => {
    if (!auth.currentUser?.email) return;
    setLoading(true);

    try {
      // 1. Find Company & Employee ID
      const companiesSnap = await getDocs(collection(db, "companies"));
      let companyId = null;
      let employeeId = null;

      for (const companyDoc of companiesSnap.docs) {
          const empQuery = query(
              collection(db, "companies", companyDoc.id, "employees"), 
              where("email", "==", auth.currentUser.email)
          );
          const empSnap = await getDocs(empQuery);
          if (!empSnap.empty) {
              companyId = companyDoc.id;
              employeeId = empSnap.docs[0].id;
              break;
          }
      }

      if (!companyId || !employeeId) {
          Alert.alert("Error", "Could not find your employee record.");
          setLoading(false);
          return;
      }

      // 2. Get Published Schedules
      // We'll fetch the latest published schedule for now
      const q = query(
          collection(db, "companies", companyId, "schedules"), 
          where("status", "==", "published"),
          orderBy("createdAt", "desc"),
          limit(5) // Get last 5 schedules to cover future weeks
      );
      
      const scheduleSnap = await getDocs(q);
      const myShifts: any[] = [];

      scheduleSnap.forEach(doc => {
          const data = doc.data();
          const weekOf = data.weekOf;
          
          Object.entries(data.shifts).forEach(([day, dayShifts]: [string, any]) => {
              Object.entries(dayShifts).forEach(([shiftTime, slot]: [string, any]) => {
                  if (slot?.id === employeeId) {
                      myShifts.push({
                          id: `${doc.id}_${day}_${shiftTime}`,
                          weekOf,
                          day,
                          shift: shiftTime,
                          role: slot.role || 'Staff'
                      });
                  }
              });
          });
      });

      // Sort by date (approximate logic for MVP)
      // In a real app, we'd parse dates properly.
      setShifts(myShifts);

    } catch (error) {
      console.error("Error loading shifts:", error);
      Alert.alert("Error", "Failed to load schedule");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
      return (
          <View style={styles.center}>
              <ActivityIndicator size="large" color="#5865F2" />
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
        <Text style={styles.title}>My Schedule</Text>
      </View>

      {shifts.length === 0 ? (
          <View style={styles.center}>
              <Text style={{color: '#9CA3AF', fontSize: 16}}>No upcoming shifts found.</Text>
          </View>
      ) : (
          <FlatList
            data={shifts}
            keyExtractor={item => item.id}
            contentContainerStyle={{padding: 20}}
            renderItem={({item}) => (
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.dayText}>{item.day}</Text>
                        <Text style={styles.weekText}>Week of {item.weekOf}</Text>
                    </View>
                    <View style={styles.shiftDetails}>
                        <Text style={styles.shiftTime}>{item.shift.charAt(0).toUpperCase() + item.shift.slice(1)}</Text>
                        <Text style={styles.roleText}>{item.role}</Text>
                    </View>
                </View>
            )}
          />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1020' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1F2937' },
  backButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1F2937', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 24, marginRight: 16, borderWidth: 1, borderColor: '#374151' },
  backButtonText: { color: '#fff', marginLeft: 8, fontWeight: '600', fontSize: 14 },
  title: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  card: { backgroundColor: '#1F2937', borderRadius: 12, padding: 15, marginBottom: 15 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  dayText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  weekText: { color: '#9CA3AF', fontSize: 14 },
  shiftDetails: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  shiftTime: { color: '#60A5FA', fontSize: 16, fontWeight: '600' },
  roleText: { color: '#D1D5DB', fontSize: 14, backgroundColor: '#374151', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 }
});
