import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from "react-native";
import { db } from "../firebaseConfig";
import { addDoc, collection, getDocs, serverTimestamp, updateDoc, doc } from "firebase/firestore";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from '@expo/vector-icons';

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHIFTS = ["morning", "afternoon", "evening"];

export default function Employees({ navigation, route }: any) {
  const { companyId, onboarding } = route.params;
  const [employees, setEmployees] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [contractType, setContractType] = useState("Zero-hours");
  const [minHours, setMinHours] = useState("0");
  const [location, setLocation] = useState("Main");
  const [maxShifts, setMaxShifts] = useState("5");
  const [payRate, setPayRate] = useState("");
  const [loading, setLoading] = useState(false);

  const employeesRef = collection(db, "companies", companyId, "employees");

  const loadEmployees = async () => {
    try {
      const snap = await getDocs(employeesRef);
      setEmployees(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.error("Error loading employees:", error);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const addEmployee = async () => {
    if (!name.trim()) {
      Alert.alert("Error", "Enter name");
      return;
    }

    setLoading(true);
    try {
      await addDoc(employeesRef, {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role: role.trim(),
        contractType,
        minHours: Number(minHours) || 0,
        location: location.trim(),
        maxShiftsPerWeek: Number(maxShifts) || 5,
        payRate: Number(payRate) || 0,
        createdAt: serverTimestamp(),
        availability: {}, // Initialize empty
      });
      setName("");
      setEmail("");
      setRole("");
      setMaxShifts("5");
      setPayRate("");
      loadEmployees();
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleAvailability = async (emp: any, day: string, shift: string) => {
    const currentDayShifts = emp.availability?.[day] || [];
    const isActive = currentDayShifts.includes(shift);
    
    const updatedDayShifts = isActive
      ? currentDayShifts.filter((s: string) => s !== shift)
      : [...currentDayShifts, shift];

    // Optimistic update
    const updatedEmployees = employees.map(e => {
        if (e.id === emp.id) {
            return {
                ...e,
                availability: {
                    ...e.availability,
                    [day]: updatedDayShifts
                }
            };
        }
        return e;
    });
    setEmployees(updatedEmployees);

    try {
        await updateDoc(doc(db, "companies", companyId, "employees", emp.id), {
            [`availability.${day}`]: updatedDayShifts
        });
    } catch (error) {
        console.error("Failed to update availability", error);
        loadEmployees(); // Revert on error
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
            {!onboarding && (
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={20} color="#fff" />
                    <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>
            )}
            <Text style={styles.title}>{onboarding ? "Step 2: Add Employees" : "Employees"}</Text>
        </View>

        {onboarding && (
            <View style={{backgroundColor: '#3B82F6', padding: 15, borderRadius: 8, marginBottom: 20}}>
                <Text style={{color: '#fff', fontWeight: 'bold'}}>Welcome to ShiftMate! 👋</Text>
                <Text style={{color: '#DBEAFE', marginTop: 5}}>
                    Add your staff members below. You can set their availability by tapping the days/shifts on their card.
                </Text>
            </View>
        )}

        <View style={styles.form}>
          <Text style={{color: '#9CA3AF', marginBottom: 5, fontSize: 12}}>Employee Details</Text>
          <TextInput
            style={styles.input}
            placeholder="Full Name (e.g. John Smith)"
            placeholderTextColor="#6B7280"
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="Email Address (for login & notifications)"
            placeholderTextColor="#6B7280"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            placeholder="Job Role (e.g. Manager, Barista, Guard)"
            placeholderTextColor="#6B7280"
            value={role}
            onChangeText={setRole}
          />
          <View style={{flexDirection: 'row', gap: 10}}>
            <TextInput
                style={[styles.input, {flex: 1}]}
                placeholder="Work Location (e.g. Main Branch)"
                placeholderTextColor="#6B7280"
                value={location}
                onChangeText={setLocation}
            />
            <TextInput
                style={[styles.input, {flex: 1}]}
                placeholder="Contract Type (e.g. Full-time)"
                placeholderTextColor="#6B7280"
                value={contractType}
                onChangeText={setContractType}
            />
          </View>
          <View style={{flexDirection: 'row', gap: 10}}>
            <TextInput
                style={[styles.input, {flex: 1}]}
                placeholder="Min Guaranteed Hours (e.g. 20)"
                placeholderTextColor="#6B7280"
                value={minHours}
                onChangeText={setMinHours}
                keyboardType="numeric"
            />
            <TextInput
                style={[styles.input, {flex: 1}]}
                placeholder="Max Shifts Per Week (e.g. 5)"
                placeholderTextColor="#6B7280"
                value={maxShifts}
                onChangeText={setMaxShifts}
                keyboardType="numeric"
            />
          </View>
          <TextInput
            style={styles.input}
            placeholder="Hourly Pay Rate (£)"
            placeholderTextColor="#6B7280"
            value={payRate}
            onChangeText={setPayRate}
            keyboardType="numeric"
          />
          <TouchableOpacity 
            style={[styles.addButton, loading && { opacity: 0.5 }]} 
            onPress={addEmployee}
            disabled={loading}
          >
            <Text style={styles.addButtonText}>{loading ? "Adding..." : "+ Add Employee"}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.list}>
          {employees.map((emp) => (
            <View key={emp.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.empName}>{emp.name}</Text>
                <Text style={styles.empRole}>
                    {emp.role || "No Role"} • {emp.location || "Main"} • {emp.contractType || "Zero-hours"}
                </Text>
                <Text style={{color: '#9CA3AF', fontSize: 12, marginTop: 2}}>
                    Guaranteed: {emp.minHours || 0}h • Max: {emp.maxShiftsPerWeek || 5} shifts • £{emp.payRate || 0}/hr
                </Text>
              </View>
              
              <View style={styles.availabilityGrid}>
                {DAYS.map(day => (
                    <View key={day} style={styles.dayRow}>
                        <Text style={styles.dayLabel}>{day}</Text>
                        <View style={styles.shiftsRow}>
                            {SHIFTS.map(shift => {
                                const active = emp.availability?.[day]?.includes(shift);
                                return (
                                    <TouchableOpacity
                                        key={shift}
                                        style={[styles.shiftChip, active && styles.shiftChipActive]}
                                        onPress={() => toggleAvailability(emp, day, shift)}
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
            </View>
          ))}
        </View>

        {onboarding && employees.length > 0 && (
            <TouchableOpacity 
                style={{
                    marginTop: 30, 
                    backgroundColor: '#059669', 
                    padding: 16, 
                    borderRadius: 8, 
                    alignItems: 'center',
                    marginBottom: 40
                }}
                onPress={() => navigation.navigate("Schedule", { companyId, onboarding: true })}
            >
                <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 18}}>Next: Generate Schedule →</Text>
            </TouchableOpacity>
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
  form: { backgroundColor: "#1F2937", padding: 15, borderRadius: 12, marginBottom: 20 },
  input: { backgroundColor: "#374151", color: "#fff", padding: 12, borderRadius: 8, marginBottom: 10 },
  addButton: { backgroundColor: "#2563EB", padding: 15, borderRadius: 8, alignItems: "center" },
  addButtonText: { color: "#fff", fontWeight: "bold" },
  list: { gap: 15 },
  card: { backgroundColor: "#1F2937", padding: 15, borderRadius: 12 },
  cardHeader: { marginBottom: 10 },
  empName: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  empRole: { color: "#9CA3AF", fontSize: 14 },
  availabilityGrid: { gap: 8 },
  dayRow: { flexDirection: "row", alignItems: "center" },
  dayLabel: { color: "#9CA3AF", width: 40, fontSize: 14, fontWeight: "600" },
  shiftsRow: { flexDirection: "row", gap: 6, flex: 1, flexWrap: "wrap" },
  shiftChip: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 4, backgroundColor: "#374151", borderWidth: 1, borderColor: "#4B5563" },
  shiftChipActive: { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  shiftText: { color: "#9CA3AF", fontSize: 12 },
  shiftTextActive: { color: "#fff" },
});
