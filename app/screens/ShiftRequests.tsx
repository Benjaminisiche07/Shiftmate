import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Modal, TextInput, FlatList, ActivityIndicator } from "react-native";
import { db } from "../firebaseConfig";
import { addDoc, collection, getDocs, query, orderBy, serverTimestamp, updateDoc, doc, getDoc } from "firebase/firestore";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from '@expo/vector-icons';

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHIFTS = ["morning", "afternoon", "evening"];

export default function ShiftRequests({ navigation, route }: any) {
  const { companyId } = route.params;
  const [requests, setRequests] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);

  // Form State
  const [requesterId, setRequesterId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [day, setDay] = useState(DAYS[0]);
  const [shift, setShift] = useState(SHIFTS[0]);
  const [reason, setReason] = useState("");

  const requestsRef = collection(db, "companies", companyId, "requests");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Check subscription
      const companyDoc = await getDoc(doc(db, "companies", companyId));
      const subscriptionStatus = companyDoc.data()?.subscriptionStatus;
      
      if (subscriptionStatus !== 'premium') {
        setIsPremium(false);
        setLoading(false);
        return;
      }
      setIsPremium(true);

      // Load employees
      const empSnap = await getDocs(collection(db, "companies", companyId, "employees"));
      const empList = empSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setEmployees(empList);

      // Load requests
      const q = query(requestsRef, orderBy("createdAt", "desc"));
      const reqSnap = await getDocs(q);
      setRequests(reqSnap.docs.map(d => ({ id: d.id, ...d.data() })));

    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const submitRequest = async () => {
    if (!requesterId || !reason) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    try {
      const requester = employees.find(e => e.id === requesterId);
      const target = employees.find(e => e.id === targetId);

      await addDoc(requestsRef, {
        requesterId,
        requesterName: requester?.name || "Unknown",
        targetId: targetId || null,
        targetName: target?.name || "Open Shift",
        day,
        shift,
        reason,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      setModalVisible(false);
      setReason("");
      loadData();
      Alert.alert("Success", "Request submitted");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const updateStatus = async (id: string, status: "approved" | "denied") => {
    try {
      await updateDoc(doc(requestsRef, id), { status });
      
      // Find the request to get details
      const request = requests.find(r => r.id === id);
      if (request) {
          // Notify Requester
          await addDoc(collection(db, "notifications"), {
              userId: request.requesterId,
              title: `Request ${status === 'approved' ? 'Approved' : 'Denied'}`,
              message: `Your request for ${request.day} ${request.shift} has been ${status}.`,
              read: false,
              createdAt: serverTimestamp(),
              type: status === 'approved' ? 'info' : 'alert'
          });
      }

      // Optimistic update
      setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved": return "#059669";
      case "denied": return "#DC2626";
      default: return "#D97706";
    }
  };

  if (loading) {
    return (
      <View style={{flex:1, justifyContent:'center', alignItems:'center', backgroundColor: '#0B1020'}}>
        <ActivityIndicator size="large" color="#4F8EF7" />
      </View>
    );
  }

  if (!isPremium) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Shift Requests</Text>
          <View style={{width: 24}} />
        </View>
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24}}>
          <Ionicons name="lock-closed" size={64} color="#F59E0B" />
          <Text style={{color: '#fff', fontSize: 24, fontWeight: 'bold', marginTop: 16, textAlign: 'center'}}>Premium Feature</Text>
          <Text style={{color: '#9CA3AF', fontSize: 16, marginTop: 8, textAlign: 'center', marginBottom: 32}}>
            Upgrade to ShiftMate Premium to enable shift swap requests and approvals.
          </Text>
          <TouchableOpacity 
            style={{backgroundColor: '#F59E0B', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8}}
            onPress={() => navigation.navigate("SubscriptionScreen", { companyId })}
          >
            <Text style={{color: '#fff', fontWeight: 'bold', fontSize: 16}}>Upgrade Now</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                <Ionicons name="arrow-back" size={20} color="#fff" />
                <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Shift Requests</Text>
        </View>

        <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
            <Text style={styles.addButtonText}>+ New Request</Text>
        </TouchableOpacity>

        <View style={styles.list}>
            {requests.map(req => (
                <View key={req.id} style={[styles.card, { borderLeftColor: getStatusColor(req.status), borderLeftWidth: 4 }]}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.reqTitle}>
                            {req.requesterName} ➔ {req.targetName}
                        </Text>
                        <View style={[styles.badge, { backgroundColor: getStatusColor(req.status) }]}>
                            <Text style={styles.badgeText}>{req.status.toUpperCase()}</Text>
                        </View>
                    </View>
                    
                    <Text style={styles.reqDetails}>
                        {req.day} {req.shift} • "{req.reason}"
                    </Text>

                    {req.status === "pending" && (
                        <View style={styles.actions}>
                            <TouchableOpacity 
                                style={[styles.actionBtn, { backgroundColor: "#DC2626" }]}
                                onPress={() => updateStatus(req.id, "denied")}
                            >
                                <Text style={styles.actionText}>Deny</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={[styles.actionBtn, { backgroundColor: "#059669" }]}
                                onPress={() => updateStatus(req.id, "approved")}
                            >
                                <Text style={styles.actionText}>Approve</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            ))}
            {requests.length === 0 && !loading && (
                <Text style={styles.emptyText}>No requests found.</Text>
            )}
        </View>
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>New Shift Request</Text>
                
                <Text style={styles.label}>Requester:</Text>
                <View style={styles.pickerContainer}>
                    {employees.map(e => (
                        <TouchableOpacity 
                            key={e.id} 
                            style={[styles.chip, requesterId === e.id && styles.activeChip]}
                            onPress={() => setRequesterId(e.id)}
                        >
                            <Text style={[styles.chipText, requesterId === e.id && styles.activeChipText]}>{e.name}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <Text style={styles.label}>Swap With (Optional):</Text>
                <View style={styles.pickerContainer}>
                    <TouchableOpacity 
                        style={[styles.chip, targetId === "" && styles.activeChip]}
                        onPress={() => setTargetId("")}
                    >
                        <Text style={[styles.chipText, targetId === "" && styles.activeChipText]}>Open Shift</Text>
                    </TouchableOpacity>
                    {employees.map(e => (
                        <TouchableOpacity 
                            key={e.id} 
                            style={[styles.chip, targetId === e.id && styles.activeChip]}
                            onPress={() => setTargetId(e.id)}
                        >
                            <Text style={[styles.chipText, targetId === e.id && styles.activeChipText]}>{e.name}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={styles.row}>
                    <View style={{flex: 1}}>
                        <Text style={styles.label}>Day:</Text>
                        <View style={styles.pickerContainer}>
                            {DAYS.map(d => (
                                <TouchableOpacity key={d} style={[styles.miniChip, day === d && styles.activeChip]} onPress={() => setDay(d)}>
                                    <Text style={[styles.chipText, day === d && styles.activeChipText]}>{d}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>

                <Text style={styles.label}>Reason:</Text>
                <TextInput 
                    style={styles.input} 
                    placeholder="e.g. Doctor's appointment" 
                    placeholderTextColor="#9CA3AF"
                    value={reason}
                    onChangeText={setReason}
                />

                <View style={styles.modalActions}>
                    <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                        <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.submitBtn} onPress={submitRequest}>
                        <Text style={styles.submitText}>Submit Request</Text>
                    </TouchableOpacity>
                </View>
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
  addButton: { backgroundColor: "#2563EB", padding: 15, borderRadius: 8, alignItems: "center", marginBottom: 20 },
  addButtonText: { color: "#fff", fontWeight: "bold" },
  list: { gap: 12 },
  card: { backgroundColor: "#1F2937", padding: 16, borderRadius: 8 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  reqTitle: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "bold" },
  reqDetails: { color: "#9CA3AF", marginBottom: 12 },
  actions: { flexDirection: "row", gap: 10, justifyContent: "flex-end" },
  actionBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6 },
  actionText: { color: "#fff", fontSize: 12, fontWeight: "bold" },
  emptyText: { color: "#6B7280", textAlign: "center", marginTop: 20 },
  
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: 20 },
  modalContent: { backgroundColor: "#1F2937", borderRadius: 12, padding: 20, maxHeight: "90%" },
  modalTitle: { color: "#fff", fontSize: 20, fontWeight: "bold", marginBottom: 15 },
  label: { color: "#9CA3AF", marginBottom: 8, marginTop: 10 },
  pickerContainer: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, backgroundColor: "#374151" },
  miniChip: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: "#374151", marginBottom: 5 },
  activeChip: { backgroundColor: "#2563EB" },
  chipText: { color: "#9CA3AF", fontSize: 12 },
  activeChipText: { color: "#fff", fontWeight: "bold" },
  input: { backgroundColor: "#374151", color: "#fff", padding: 12, borderRadius: 8, marginTop: 5 },
  row: { flexDirection: "row", gap: 10 },
  modalActions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 20 },
  cancelBtn: { padding: 12 },
  cancelText: { color: "#9CA3AF" },
  submitBtn: { backgroundColor: "#2563EB", padding: 12, borderRadius: 8 },
  submitText: { color: "#fff", fontWeight: "bold" },
});
