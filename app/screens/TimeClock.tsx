import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Platform, ActivityIndicator } from "react-native";
import { db } from "../firebaseConfig";
import { addDoc, collection, getDocs, query, where, serverTimestamp, updateDoc, doc, orderBy } from "firebase/firestore";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from '@expo/vector-icons';

export default function TimeClock({ navigation, route }: any) {
  const { companyId } = route.params;
  const [employees, setEmployees] = useState<any[]>([]);
  const [activeShifts, setActiveShifts] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  const timeEntriesRef = collection(db, "companies", companyId, "time_entries");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load employees
      const empSnap = await getDocs(collection(db, "companies", companyId, "employees"));
      const empList = empSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setEmployees(empList);

      // Load active shifts (where endTime is null)
      const activeQuery = query(timeEntriesRef, where("endTime", "==", null));
      const activeSnap = await getDocs(activeQuery);
      
      const active: Record<string, any> = {};
      activeSnap.forEach(doc => {
        const data = doc.data();
        active[data.employeeId] = { id: doc.id, ...data };
      });
      setActiveShifts(active);

    } catch (error) {
      console.error("Error loading data:", error);
      Alert.alert("Error", "Failed to load time clock data");
    } finally {
      setLoading(false);
    }
  };

  const handleClockIn = async (employee: any) => {
    try {
      const docRef = await addDoc(timeEntriesRef, {
        employeeId: employee.id,
        employeeName: employee.name,
        startTime: serverTimestamp(),
        endTime: null,
        payRate: employee.payRate || 0,
      });
      
      setActiveShifts(prev => ({
        ...prev,
        [employee.id]: {
            id: docRef.id,
            employeeId: employee.id,
            startTime: new Date(), // Optimistic
        }
      }));
      Alert.alert("Clocked In", `${employee.name} is now on the clock.`);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const handleClockOut = async (employee: any) => {
    const shift = activeShifts[employee.id];
    if (!shift) return;

    try {
      await updateDoc(doc(timeEntriesRef, shift.id), {
        endTime: serverTimestamp(),
      });
      
      const newActive = { ...activeShifts };
      delete newActive[employee.id];
      setActiveShifts(newActive);
      
      Alert.alert("Clocked Out", `${employee.name} has finished their shift.`);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const exportPayroll = async () => {
    if (Platform.OS !== 'web') {
        Alert.alert("Info", "CSV Export is currently only supported on Web.");
        return;
    }

    try {
        // Fetch all completed shifts
        const q = query(timeEntriesRef, where("endTime", "!=", null), orderBy("endTime", "desc"));
        const snap = await getDocs(q);
        
        const rows = [
            ["Employee", "Date", "Start Time", "End Time", "Hours", "Rate", "Total Pay"]
        ];

        snap.forEach(doc => {
            const data = doc.data();
            const start = data.startTime?.toDate();
            const end = data.endTime?.toDate();
            
            if (start && end) {
                const durationMs = end.getTime() - start.getTime();
                const hours = (durationMs / (1000 * 60 * 60)).toFixed(2);
                const rate = data.payRate || 0;
                const totalPay = (parseFloat(hours) * rate).toFixed(2);
                
                rows.push([
                    data.employeeName,
                    start.toLocaleDateString(),
                    start.toLocaleTimeString(),
                    end.toLocaleTimeString(),
                    hours,
                    `£${rate}`,
                    `£${totalPay}`
                ]);
            }
        });

        const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "payroll_export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

    } catch (error: any) {
        console.error(error);
        Alert.alert("Error", "Failed to export payroll");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                <Ionicons name="arrow-back" size={20} color="#fff" />
                <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Time Clock</Text>
        </View>

        <View style={styles.actions}>
            <TouchableOpacity style={styles.exportButton} onPress={exportPayroll}>
                <Text style={styles.exportButtonText}>📥 Export Payroll (CSV)</Text>
            </TouchableOpacity>
        </View>

        {loading ? (
            <ActivityIndicator size="large" color="#5865F2" />
        ) : (
            <View style={styles.list}>
                {employees.map(emp => {
                    const isActive = !!activeShifts[emp.id];
                    return (
                        <View key={emp.id} style={[styles.card, isActive && styles.activeCard]}>
                            <View>
                                <Text style={styles.empName}>{emp.name}</Text>
                                <Text style={styles.empStatus}>
                                    {isActive ? "🟢 Working Now" : "⚪ Offline"}
                                </Text>
                            </View>
                            
                            <TouchableOpacity 
                                style={[styles.clockButton, isActive ? styles.clockOut : styles.clockIn]}
                                onPress={() => isActive ? handleClockOut(emp) : handleClockIn(emp)}
                            >
                                <Text style={styles.clockButtonText}>
                                    {isActive ? "Clock Out" : "Clock In"}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    );
                })}
            </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B1020" },
  scrollContent: { padding: 20 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  backButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1F2937', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 24, marginRight: 16, borderWidth: 1, borderColor: '#374151' },
  backButtonText: { color: '#fff', marginLeft: 8, fontWeight: '600', fontSize: 14 },
  title: { fontSize: 28, fontWeight: "bold", color: "#fff" },
  actions: { marginBottom: 20, alignItems: "flex-end" },
  exportButton: { backgroundColor: "#059669", paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 },
  exportButtonText: { color: "#fff", fontWeight: "bold" },
  list: { gap: 12 },
  card: { 
    backgroundColor: "#1F2937", 
    padding: 16, 
    borderRadius: 12, 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center" 
  },
  activeCard: {
    borderColor: "#059669",
    borderWidth: 1,
    backgroundColor: "rgba(5, 150, 105, 0.1)",
  },
  empName: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  empStatus: { color: "#9CA3AF", marginTop: 4 },
  clockButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8 },
  clockIn: { backgroundColor: "#2563EB" },
  clockOut: { backgroundColor: "#DC2626" },
  clockButtonText: { color: "#fff", fontWeight: "bold" },
});
