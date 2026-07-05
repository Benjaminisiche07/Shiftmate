import React, { useEffect, useState, useRef } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Modal, FlatList, Platform, Animated, ActivityIndicator, Easing, TextInput } from "react-native";
import { db } from "../firebaseConfig";
import { addDoc, collection, getDocs, serverTimestamp, query, orderBy, limit, where } from "firebase/firestore";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from '@expo/vector-icons';

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHIFTS = ["morning", "afternoon", "evening"];

// MVP Requirements
const REQUIREMENTS: Record<string, Record<string, { role: string }>> = {
  Mon: { morning: { role: "Manager" }, afternoon: { role: "Staff" }, evening: { role: "Staff" } },
  Tue: { morning: { role: "Manager" }, afternoon: { role: "Staff" }, evening: { role: "Staff" } },
  Wed: { morning: { role: "Manager" }, afternoon: { role: "Staff" }, evening: { role: "Staff" } },
  Thu: { morning: { role: "Manager" }, afternoon: { role: "Staff" }, evening: { role: "Staff" } },
  Fri: { morning: { role: "Manager" }, afternoon: { role: "Staff" }, evening: { role: "Staff" } },
  Sat: { morning: { role: "Manager" }, afternoon: { role: "Staff" }, evening: { role: "Staff" } },
  Sun: { morning: { role: "Manager" }, afternoon: { role: "Staff" }, evening: { role: "Staff" } },
};

export default function Schedule({ navigation, route }: any) {
  const { companyId, onboarding } = route.params;
  const [employees, setEmployees] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any>({});
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{day: string, shift: string} | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
    // Blank means no filtering; defaulting to a location can silently exclude all employees.
    const [filterLocation, setFilterLocation] = useState("");
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>('free');
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

    const roleMatches = (requiredRole: string | undefined, employeeRole: string | undefined) => {
        if (!requiredRole) return true;
        const required = requiredRole.trim().toLowerCase();
        const actual = (employeeRole || 'staff').trim().toLowerCase();

        if (required === 'manager') return actual === 'manager' || actual === 'owner';
        if (required === 'staff') return actual === 'staff' || actual === '';
        return actual === required;
    };

  useEffect(() => {
    const loadData = async () => {
      try {
        // Load Employees
        const snap = await getDocs(collection(db, "companies", companyId, "employees"));
        setEmployees(snap.docs.map((d) => ({ id: d.id, ...d.data() })));

        // Load Company Subscription Status
        const companySnap = await getDocs(query(collection(db, "companies"), where("__name__", "==", companyId)));
        if (!companySnap.empty) {
            setSubscriptionStatus(companySnap.docs[0].data().subscriptionStatus || 'free');
        }
      } catch (error) {
        console.error("Error loading data:", error);
      }
    };
    loadData();
  }, [companyId]);

  const generateSchedule = async () => {
    setIsGenerating(true);
    // Reset animation
    fadeAnim.setValue(0);
    scaleAnim.setValue(0.95);

        try {
            // Simulate processing time for effect
            await new Promise(resolve => setTimeout(resolve, 1500));

            if (employees.length === 0) {
                Alert.alert('No employees', 'Add employees and set availability before generating a schedule.');
                return;
            }

            const generated: any = {};
            const shiftCount: Record<string, number> = {};
            const hoursAssigned: Record<string, number> = {};

            // Initialize shift counts
            employees.forEach((emp) => {
                shiftCount[emp.id] = 0;
                hoursAssigned[emp.id] = 0;
            });

            const locationFilter = filterLocation.trim().toLowerCase();

            DAYS.forEach((day) => {
                generated[day] = {};

                SHIFTS.forEach((shift) => {
                    const requiredRole = REQUIREMENTS?.[day]?.[shift]?.role;

                    const available = employees.filter((emp) => {
          // Location Filter (Supports multiple locations per employee)
                    if (locationFilter) {
                        const empLocs = typeof emp.location === 'string' ? emp.location.toLowerCase() : '';
                        if (!empLocs.includes(locationFilter)) return false;
                    }

          // Basic Availability
          if (!emp.availability?.[day]?.includes(shift)) return false;
          
          // Max Shifts Per Week
          if ((shiftCount[emp.id] ?? 0) >= (emp.maxShiftsPerWeek ?? 5)) return false;

          // Compliance: No Double Shifts (Max 1 shift per day)
          // Check if employee is already assigned to ANY shift on this day
          const alreadyAssignedToday = Object.values(generated[day] || {}).some((slot: any) => slot?.id === emp.id);
          if (alreadyAssignedToday) return false;

          // Compliance: Rest Period (No Morning if worked Evening yesterday)
          if (shift === 'morning') {
              const prevDayIndex = DAYS.indexOf(day) - 1;
              if (prevDayIndex >= 0) {
                  const prevDay = DAYS[prevDayIndex];
                  const workedEveningYesterday = generated[prevDay]?.['evening']?.id === emp.id;
                  if (workedEveningYesterday) return false;
              }
          }

                        return true;
                    });

                    const roleMatched = available.filter((emp) => roleMatches(requiredRole, emp.role));
                    const candidates = roleMatched.length > 0 ? roleMatched : available;

                    if (candidates.length === 0) {
                        generated[day][shift] = null; // Unassigned
                        return;
                    }

        // Sort by Priority:
        // 1. Needs Hours (Guaranteed Hours not met)
        // 2. Least Assigned (Fairness)
                    candidates.sort((a, b) => {
            const aNeedsHours = (hoursAssigned[a.id] || 0) < (a.minHours || 0);
            const bNeedsHours = (hoursAssigned[b.id] || 0) < (b.minHours || 0);

            if (aNeedsHours && !bNeedsHours) return -1;
            if (!aNeedsHours && bNeedsHours) return 1;

            return shiftCount[a.id] - shiftCount[b.id];
                    });

                    const chosen = candidates[0];
                    const needsHours = (hoursAssigned[chosen.id] || 0) < (chosen.minHours || 0);
                    const usedFallback = roleMatched.length === 0 && available.length > 0;
        
        // Store object with reason
                    generated[day][shift] = {
            id: chosen.id,
            name: chosen.name,
            role: requiredRole || chosen.role || 'Staff',
            reason: needsHours 
                ? `Guaranteed Hours Priority (${hoursAssigned[chosen.id]}/${chosen.minHours}h)`
                : `${usedFallback ? `Fallback (no ${requiredRole} available) • ` : ''}Available • ${shiftCount[chosen.id]} shifts`
                    };
                    shiftCount[chosen.id]++;
                    hoursAssigned[chosen.id] += 8; // Assume 8h shift
                });
            });

            const assignedCount = Object.values(generated).reduce((acc: number, dayShifts: any) => {
                return acc + Object.values(dayShifts).filter(Boolean).length;
            }, 0);

            if (assignedCount === 0) {
                Alert.alert(
                    'No assignments found',
                    `No employees matched your availability/location filters.\n\nTry clearing “Filter by Location” or setting availability for more shifts.`
                );
            }

            setSchedule(generated);
            setStatus('draft');

            // Animate in
            Animated.parallel([
                    Animated.timing(fadeAnim, {
                            toValue: 1,
                            duration: 500,
                            useNativeDriver: true,
                            easing: Easing.out(Easing.cubic),
                    }),
                    Animated.spring(scaleAnim, {
                            toValue: 1,
                            friction: 8,
                            tension: 40,
                            useNativeDriver: true,
                    })
            ]).start();
        } catch (error: any) {
            console.error('Error generating schedule:', error);
            Alert.alert('Error', error?.message || 'Failed to generate schedule');
        } finally {
            setIsGenerating(false);
        }
  };

  const saveSchedule = async (saveStatus: 'draft' | 'published') => {
    try {
      await addDoc(collection(db, "companies", companyId, "schedules"), {
        weekOf: new Date().toISOString().slice(0, 10),
        shifts: schedule,
        createdAt: serverTimestamp(),
        source: "manual-save",
        status: saveStatus
      });

      if (saveStatus === 'published') {
        // Notify all assigned employees
        const assignedEmployeeIds = new Set<string>();
        Object.values(schedule).forEach((dayShifts: any) => {
            Object.values(dayShifts).forEach((slot: any) => {
                if (slot?.id) assignedEmployeeIds.add(slot.id);
            });
        });

        assignedEmployeeIds.forEach(async (empId) => {
            await addDoc(collection(db, "notifications"), {
                userId: empId,
                title: "New Schedule Published",
                message: "A new schedule has been posted. Check your shifts.",
                read: false,
                createdAt: serverTimestamp(),
                type: "info"
            });
        });
      }

      if (onboarding) {
          Alert.alert(
              "Setup Complete! 🎉", 
              "You have successfully set up your business, added employees, and created your first schedule.",
              [
                  { text: "Go to Dashboard", onPress: () => navigation.replace("Dashboard") }
              ]
          );
      } else {
          Alert.alert("Success", `Schedule ${saveStatus === 'draft' ? 'saved as draft' : 'published'}!`);
      }
      setStatus(saveStatus);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const loadLastSchedule = async () => {
      setIsGenerating(true);
      try {
          const q = query(collection(db, "companies", companyId, "schedules"), orderBy("createdAt", "desc"), limit(1));
          const snap = await getDocs(q);
          if (!snap.empty) {
              const data = snap.docs[0].data();
              setSchedule(data.shifts || {});
              setStatus('draft'); // Load as draft so we can edit
              Alert.alert("Loaded", "Loaded previous schedule as a draft.");
          } else {
              Alert.alert("Info", "No previous schedules found.");
          }
      } catch (error) {
          console.error(error);
          Alert.alert("Error", "Failed to load schedule");
      } finally {
          setIsGenerating(false);
      }
  };

  const handlePrint = () => {
    if (Platform.OS === 'web') {
        window.print();
    } else {
        Alert.alert("Info", "Printing is only supported on web for now.");
    }
  };

  const openOverrideModal = (day: string, shift: string) => {
    setSelectedSlot({ day, shift });
    setModalVisible(true);
  };

  const applyOverride = (employeeId: string | null) => {
    if (selectedSlot) {
        const emp = employees.find(e => e.id === employeeId);
        setSchedule((prev: any) => ({
            ...prev,
            [selectedSlot.day]: {
                ...(prev[selectedSlot.day] || {}),
                [selectedSlot.shift]: employeeId ? {
                    id: employeeId,
                    name: emp?.name || "Unknown",
                    reason: "Manual Override"
                } : null
            }
        }));
    }
    setModalVisible(false);
  };

  const getEmployeeName = (slot: any) => {
    if (!slot) return "Unassigned";
    return slot.name || "Unknown";
  };

  const calculateTotalCost = () => {
      let total = 0;
      Object.values(schedule).forEach((dayShifts: any) => {
          Object.values(dayShifts).forEach((slot: any) => {
              if (slot?.id) {
                  const emp = employees.find(e => e.id === slot.id);
                  if (emp && emp.payRate) {
                      total += (Number(emp.payRate) * 8); // Assuming 8 hour shifts
                  }
              }
          });
      });
      return total;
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
            <Text style={styles.title}>{onboarding ? "Step 3: First Schedule" : "Schedule Generator"}</Text>
        </View>

        {onboarding && (
            <View style={{backgroundColor: '#3B82F6', padding: 15, borderRadius: 8, marginBottom: 20}}>
                <Text style={{color: '#fff', fontWeight: 'bold'}}>Almost done! 🚀</Text>
                <Text style={{color: '#DBEAFE', marginTop: 5}}>
                    Click "Generate Schedule" to automatically assign shifts based on the availability you just set.
                </Text>
            </View>
        )}

        <View style={styles.actions}>
            <View style={{marginBottom: 10, width: '100%'}}>
                <Text style={{color: '#9CA3AF', marginBottom: 5}}>Filter by Location:</Text>
                <View style={{flexDirection: 'row', gap: 10}}>
                    <TextInput 
                        style={{backgroundColor: '#374151', color: '#fff', padding: 10, borderRadius: 8, flex: 1}}
                        placeholder="Leave blank for all locations (e.g. Main)"
                        placeholderTextColor="#6B7280"
                        value={filterLocation}
                        onChangeText={setFilterLocation}
                    />
                </View>
            </View>

            {Object.keys(schedule).length === 0 && !onboarding && (
                <TouchableOpacity 
                    style={[styles.button, {backgroundColor: '#4B5563', marginBottom: 10}]} 
                    onPress={loadLastSchedule}
                >
                    <Text style={styles.buttonText}>Load Last Schedule</Text>
                </TouchableOpacity>
            )}

            <TouchableOpacity 
                style={[
                    styles.button, 
                    isGenerating && { opacity: 0.7 },
                    onboarding && { backgroundColor: '#10B981', paddingVertical: 16, marginBottom: 15 } // Make it pop during onboarding
                ]} 
                onPress={generateSchedule}
                disabled={isGenerating}
            >
                {isGenerating ? (
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center'}}>
                        <ActivityIndicator color="#fff" size="small" />
                        <Text style={[styles.buttonText, onboarding && { fontSize: 18 }]}>Generating...</Text>
                    </View>
                ) : (
                    <View style={{alignItems: 'center'}}>
                        <Text style={[styles.buttonText, onboarding && { fontSize: 18 }]}>
                            {onboarding ? "✨ Generate First Schedule" : "Generate New Draft"}
                        </Text>
                        {onboarding && <Text style={{color: '#ECFDF5', fontSize: 12, marginTop: 2}}>Click here to auto-assign shifts</Text>}
                    </View>
                )}
            </TouchableOpacity>
            
            <View style={{flexDirection: 'row', gap: 10}}>
                <TouchableOpacity 
                    style={[styles.button, styles.saveButton, {flex: 1, backgroundColor: '#4B5563'}]} 
                    onPress={() => saveSchedule('draft')}
                >
                    <Text style={styles.buttonText}>Save Draft</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.button, styles.saveButton, {flex: 1}]} 
                    onPress={() => saveSchedule('published')}
                >
                    <Text style={styles.buttonText}>{onboarding ? "Publish & Finish" : "Publish"}</Text>
                </TouchableOpacity>
            </View>

            <TouchableOpacity style={[styles.button, styles.printButton]} onPress={handlePrint}>
                <Text style={[styles.buttonText, {color: '#000'}]}>Print</Text>
            </TouchableOpacity>
        </View>

        {status === 'draft' && Object.keys(schedule).length > 0 && (
            <View style={{marginBottom: 20, backgroundColor: '#FEF3C7', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#F59E0B'}}>
                <Text style={{color: '#92400E', fontWeight: 'bold', textAlign: 'center'}}>
                    ⚠️ DRAFT MODE - Not visible to employees
                </Text>
            </View>
        )}

        {Object.keys(schedule).length > 0 && (
            <View style={{marginBottom: 20, backgroundColor: '#1F2937', padding: 15, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
                <View>
                    <Text style={{color: '#9CA3AF', fontSize: 14}}>Estimated Labour Cost</Text>
                    {subscriptionStatus === 'premium' ? (
                        <Text style={{color: '#10B981', fontSize: 24, fontWeight: 'bold'}}>£{calculateTotalCost().toLocaleString()}</Text>
                    ) : (
                        <TouchableOpacity onPress={() => navigation.navigate("SubscriptionScreen", { companyId, currentPlan: subscriptionStatus })}>
                            <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 5}}>
                                <Ionicons name="lock-closed" size={16} color="#F59E0B" />
                                <Text style={{color: '#F59E0B', fontWeight: 'bold', marginLeft: 5}}>Upgrade to View</Text>
                            </View>
                        </TouchableOpacity>
                    )}
                </View>
                <View>
                    <Text style={{color: '#9CA3AF', fontSize: 14, textAlign: 'right'}}>Total Shifts</Text>
                    <Text style={{color: '#fff', fontSize: 24, fontWeight: 'bold', textAlign: 'right'}}>
                        {Object.values(schedule).reduce((acc: number, day: any) => acc + Object.values(day).filter(s => s).length, 0)}
                    </Text>
                </View>
            </View>
        )}

        {Object.keys(schedule).length > 0 && (
            <Animated.View style={[styles.grid, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                {DAYS.map(day => (
                    <View key={day} style={styles.dayColumn}>
                        <Text style={styles.dayHeader}>{day}</Text>
                        {SHIFTS.map(shift => (
                            <TouchableOpacity 
                                key={shift} 
                                style={styles.shiftCell}
                                onPress={() => openOverrideModal(day, shift)}
                            >
                                <Text style={styles.shiftLabel}>{shift}</Text>
                                <Text style={styles.assignedName}>
                                    {getEmployeeName(schedule?.[day]?.[shift])}
                                </Text>
                                {schedule?.[day]?.[shift]?.reason && (
                                    <Text style={{color: '#6B7280', fontSize: 10, marginTop: 4}}>
                                        {schedule[day][shift].reason}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        ))}
                    </View>
                ))}
            </Animated.View>
        )}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Assign to {selectedSlot?.day} {selectedSlot?.shift}</Text>
                <FlatList
                    data={[{ id: null, name: "Unassigned" }, ...employees]}
                    keyExtractor={(item) => item.id || 'unassigned'}
                    renderItem={({ item }) => (
                        <TouchableOpacity style={styles.modalItem} onPress={() => applyOverride(item.id)}>
                            <Text style={styles.modalItemText}>{item.name} {item.role ? `(${item.role})` : ''}</Text>
                        </TouchableOpacity>
                    )}
                />
                <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)}>
                    <Text style={styles.closeButtonText}>Cancel</Text>
                </TouchableOpacity>
            </View>
        </View>
      </Modal>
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
    actions: { flexDirection: "column", gap: 10, marginBottom: 20 },
    button: { width: '100%', backgroundColor: "#2563EB", paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8 },
  saveButton: { backgroundColor: "#059669" },
  printButton: { backgroundColor: "#E5E7EB" },
  buttonText: { color: "#fff", fontWeight: "bold" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  dayColumn: { width: "100%", marginBottom: 15, backgroundColor: "#1F2937", borderRadius: 8, padding: 10 },
  dayHeader: { color: "#fff", fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  shiftCell: { backgroundColor: "#374151", padding: 10, borderRadius: 6, marginBottom: 8 },
  shiftLabel: { color: "#9CA3AF", fontSize: 12, textTransform: "uppercase" },
  assignedName: { color: "#fff", fontSize: 16, fontWeight: "600", marginTop: 2 },
  
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 20 },
  modalContent: { backgroundColor: "#1F2937", width: "100%", maxWidth: 400, borderRadius: 12, padding: 20, maxHeight: "80%" },
  modalTitle: { color: "#fff", fontSize: 20, fontWeight: "bold", marginBottom: 15 },
  modalItem: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: "#374151" },
  modalItemText: { color: "#fff", fontSize: 16 },
  closeButton: { marginTop: 20, alignItems: "center", padding: 10 },
  closeButtonText: { color: "#9CA3AF" },
});
