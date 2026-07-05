import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { auth, db } from "../firebaseConfig";
import { collection, getDocs, query, where, orderBy, limit, addDoc, serverTimestamp, onSnapshot } from "firebase/firestore";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from '@expo/vector-icons';

export default function Dashboard({ navigation }: any) {
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sendingReminders, setSendingReminders] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(
      collection(db, "notifications"),
      where("userId", "==", auth.currentUser.uid),
      where("read", "==", false)
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setUnreadCount(snap.size);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const loadCompanyAndRole = async () => {
      if (!auth.currentUser || !auth.currentUser.email) {
        setLoading(false);
        return;
      }

      try {
        // 1. Check if Owner
        const qOwner = query(
          collection(db, "companies"),
          where("ownerId", "==", auth.currentUser.uid)
        );

        const ownerSnap = await getDocs(qOwner);
        if (!ownerSnap.empty) {
          setCompanyId(ownerSnap.docs[0].id);
          setRole("Owner");
          setSubscriptionStatus(ownerSnap.docs[0].data().subscriptionStatus || 'free');
        } else {
          // 2. Check if Employee (using Collection Group Query - requires index in production)
          // For this MVP demo without indexes, we might have to iterate if we can't use collectionGroup easily without setup.
          // However, let's try a simpler approach for the demo:
          // We will assume for the "Multi-Manager" test that we are looking at the SAME company context 
          // or we just fetch all companies (bad practice but works for 1-2 companies in demo).
          
          const companiesSnap = await getDocs(collection(db, "companies"));
          let found = false;
          
          for (const companyDoc of companiesSnap.docs) {
              const empQuery = query(
                  collection(db, "companies", companyDoc.id, "employees"), 
                  where("email", "==", auth.currentUser.email)
              );
              const empSnap = await getDocs(empQuery);
              if (!empSnap.empty) {
                  setCompanyId(companyDoc.id);
                  setRole(empSnap.docs[0].data().role || "Staff");
                  setSubscriptionStatus(companyDoc.data().subscriptionStatus || 'free');
                  found = true;
                  break;
              }
          }
        }
      } catch (error) {
        console.error("Error loading company:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCompanyAndRole();
  }, []);

  const sendReminders = async () => {
    if (!companyId) return;
    
    if (subscriptionStatus !== 'premium') {
        Alert.alert(
            "Premium Feature",
            "Smart Notifications are available on the Premium plan.",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Upgrade", onPress: () => navigation.navigate("SubscriptionScreen", { companyId, currentPlan: subscriptionStatus }) }
            ]
        );
        return;
    }

    setSendingReminders(true);
    try {
        // Get latest published schedule
        const q = query(
            collection(db, "companies", companyId, "schedules"), 
            where("status", "==", "published"),
            orderBy("createdAt", "desc"), 
            limit(1)
        );
        const snap = await getDocs(q);
        if (snap.empty) {
            Alert.alert("Info", "No published schedule found.");
            setSendingReminders(false);
            return;
        }

        const scheduleData = snap.docs[0].data();
        const shifts = scheduleData.shifts;
        
        const today = new Date().toISOString().slice(0, 10);
        const userIdsToNotify = new Set<string>();

        Object.entries(shifts).forEach(([date, dayShifts]: [string, any]) => {
            if (date >= today) {
                Object.values(dayShifts).forEach((slot: any) => {
                    if (slot?.id) userIdsToNotify.add(slot.id);
                });
            }
        });

        if (userIdsToNotify.size === 0) {
            Alert.alert("Info", "No upcoming shifts found to remind.");
            setSendingReminders(false);
            return;
        }

        userIdsToNotify.forEach(async (uid) => {
            await addDoc(collection(db, "notifications"), {
                userId: uid,
                title: "Shift Reminder ⏰",
                message: "You have upcoming shifts this week. Please check your schedule.",
                read: false,
                createdAt: serverTimestamp(),
                type: "info"
            });
        });

        Alert.alert("Success", `Sent reminders to ${userIdsToNotify.size} employees.`);

    } catch (error: any) {
        Alert.alert("Error", error.message);
    } finally {
        setSendingReminders(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#5865F2" />
        <Text style={styles.text}>Loading company...</Text>
      </View>
    );
  }

  if (!companyId) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>No company found.</Text>
        <Text style={{color: '#9CA3AF', marginBottom: 20}}>You are not linked to any business.</Text>
        <TouchableOpacity 
            style={styles.button} 
            onPress={() => navigation.navigate("CreateBusiness")}
        >
            <Text style={styles.buttonText}>Create New Business</Text>
        </TouchableOpacity>
        <TouchableOpacity 
            style={[styles.button, {backgroundColor: '#374151', marginTop: 10}]} 
            onPress={() => {
                auth.signOut();
                navigation.replace("Login");
            }}
        >
            <Text style={styles.buttonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isManager = role === 'Owner' || role === 'Manager';
  const isPremium = subscriptionStatus === 'premium';

  const checkPremium = (action: () => void) => {
    if (isPremium) {
      action();
    } else {
      Alert.alert(
        "Premium Feature 💎",
        "This feature is available for Premium subscribers only.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Upgrade", onPress: () => navigation.navigate("SubscriptionScreen", { companyId, currentPlan: subscriptionStatus }) }
        ]
      );
    }
  };

  const DashboardCard = ({ title, subtitle, icon, color, onPress, disabled, loading, locked }: any) => (
    <TouchableOpacity
      style={[styles.card, disabled && { opacity: 0.7 }]}
      onPress={onPress}
      disabled={disabled}
    >
      <View style={[styles.iconContainer, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.cardTitle}>{title}</Text>
            {loading && <ActivityIndicator size="small" color={color} />}
            {locked && <Ionicons name="lock-closed" size={16} color="#9CA3AF" />}
        </View>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#4B5563" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.headerRow}>
            <View>
                <Text style={styles.headerTitle}>Dashboard</Text>
                <Text style={styles.headerRole}>{role} {isPremium && <Text style={{color: '#F59E0B'}}>• Premium 💎</Text>}</Text>
            </View>
            <View style={styles.headerIcons}>
                <TouchableOpacity style={[styles.iconButton, { backgroundColor: '#3B82F6' }]} onPress={() => checkPremium(() => navigation.navigate("Notifications"))}>
                    <Ionicons name="notifications" size={24} color="#fff" />
                    {unreadCount > 0 && (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                        </View>
                    )}
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconButton} onPress={() => navigation.navigate("ProfileSettings")}>
                    <Ionicons name="person-circle" size={24} color="#fff" />
                </TouchableOpacity>
            </View>
        </View>

        {!isPremium && (
          <TouchableOpacity 
            style={styles.premiumBanner}
            onPress={() => navigation.navigate("SubscriptionScreen", { companyId, currentPlan: subscriptionStatus })}
          >
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <Ionicons name="diamond" size={24} color="#F59E0B" style={{marginRight: 12}} />
              <View>
                <Text style={styles.premiumTitle}>Upgrade to Premium</Text>
                <Text style={styles.premiumSubtitle}>Unlock advanced features & insights</Text>
              </View>
            </View>
            <Ionicons name="arrow-forward" size={20} color="#F59E0B" />
          </TouchableOpacity>
        )}
        
        {isManager && (
            <DashboardCard 
                title="Manage Employees"
                subtitle="Add staff, set roles & availability"
                icon="people-circle"
                color="#3B82F6"
                onPress={() => navigation.navigate("Employees", { companyId })}
            />
        )}

        {isManager && (
            <DashboardCard 
                title="Generate Schedule"
                subtitle="Auto-assign shifts based on availability"
                icon="calendar"
                color="#10B981"
                onPress={() => navigation.navigate("Schedule", { companyId })}
            />
        )}

        {isManager && (
            <DashboardCard 
                title="Labour Cost & Hours"
                subtitle="Track costs and overtime risk"
                icon="stats-chart"
                color="#F59E0B"
                onPress={() => checkPremium(() => Alert.alert("Coming Soon", "This feature is under development."))}
                locked={!isPremium}
            />
        )}

        {isManager && (
            <DashboardCard 
                title="Send Reminders"
                subtitle="Notify staff of upcoming shifts"
                icon="megaphone"
                color="#EC4899"
                onPress={() => checkPremium(sendReminders)}
                disabled={sendingReminders}
                loading={sendingReminders}
                locked={!isPremium}
            />
        )}

        <DashboardCard 
            title="Time Clock"
            subtitle="Track hours and export payroll"
            icon="stopwatch"
            color="#8B5CF6"
            onPress={() => navigation.navigate("TimeClock", { companyId })}
        />

        <DashboardCard 
            title="Shift Requests"
            subtitle={isManager ? "Approve swaps and time off" : "Request swaps or time off"}
            icon="git-network"
            color="#F59E0B"
            onPress={() => checkPremium(() => navigation.navigate("ShiftRequests", { companyId }))}
            locked={!isPremium}
        />

        <DashboardCard 
            title="My Availability"
            subtitle="Set your preferred shifts"
            icon="calendar-clear"
            color="#06B6D4"
            onPress={() => navigation.navigate("MyAvailability", { companyId })}
        />

        <DashboardCard 
            title="My Schedule"
            subtitle="View your upcoming shifts"
            icon="today"
            color="#3B82F6"
            onPress={() => navigation.navigate("ViewSchedule")}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B1020" },
  content: { padding: 24 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0B1020" },
  text: { color: "#fff", marginTop: 10 },
  
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#0B1020'
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold'
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
  headerTitle: { fontSize: 28, fontWeight: "bold", color: "#fff" },
  headerRole: { color: '#9CA3AF', fontSize: 14, marginTop: 4 },
  headerIcons: { flexDirection: 'row', gap: 12 },
  iconButton: { padding: 8, backgroundColor: '#1F2937', borderRadius: 24 },

  button: { marginTop: 20, backgroundColor: "#5865F2", padding: 15, borderRadius: 8 },
  buttonText: { color: "#fff", fontWeight: "bold" },

  card: {
    backgroundColor: "#1F2937",
    padding: 16,
    borderRadius: 24,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardTitle: { color: "#fff", fontSize: 16, fontWeight: "600", marginBottom: 4 },
  cardSubtitle: { color: "#9CA3AF", fontSize: 13 },
  
  premiumBanner: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  premiumTitle: {
    color: '#F59E0B',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  premiumSubtitle: {
    color: '#D1D5DB',
    fontSize: 12,
  },
});
